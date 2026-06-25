import { FastifyRequest, FastifyReply } from 'fastify';
import axios from 'axios';

// Bangladesh IP ranges (APNIC data) — used as fallback
const BANGLADESH_ASN_PREFIXES = ['AS24122', 'AS24389', 'AS38193', 'AS55844'];

interface IpApiResponse {
  status: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  query: string;
  proxy: boolean;
  hosting: boolean;
  mobile: boolean;
}

const ipCache = new Map<string, { country: string; isBlocked: boolean; ts: number }>();
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes cache

/**
 * Extract the real client IP from request headers.
 * Handles Cloudflare, Nginx, AWS ALB forwarding.
 */
function getClientIp(request: FastifyRequest): string {
  const cfIp = request.headers['cf-connecting-ip'];
  const xRealIp = request.headers['x-real-ip'];
  const xForwardedFor = request.headers['x-forwarded-for'];

  if (cfIp) return Array.isArray(cfIp) ? cfIp[0] : cfIp;
  if (xRealIp) return Array.isArray(xRealIp) ? xRealIp[0] : xRealIp;
  if (xForwardedFor) {
    const ips = Array.isArray(xForwardedFor)
      ? xForwardedFor[0]
      : xForwardedFor;
    return ips.split(',')[0].trim();
  }

  return request.socket.remoteAddress || '127.0.0.1';
}

/**
 * Check if an IP is from Bangladesh using ip-api.com
 */
async function checkIpLocation(ip: string): Promise<{
  country: string;
  countryCode: string;
  isProxy: boolean;
  isHosting: boolean;
}> {
  const apiKey = process.env.IP_API_KEY;
  const fields = 'status,country,countryCode,proxy,hosting,mobile,query';
  
  // ip-api.com Pro supports proxy detection
  const url = apiKey
    ? `http://pro.ip-api.com/json/${ip}?fields=${fields}&key=${apiKey}`
    : `http://ip-api.com/json/${ip}?fields=${fields}`;

  const response = await axios.get<IpApiResponse>(url, { timeout: 3000 });
  
  return {
    country: response.data.country,
    countryCode: response.data.countryCode,
    isProxy: response.data.proxy || false,
    isHosting: response.data.hosting || false,
  };
}

/**
 * Geo-block middleware — blocks non-Bangladesh IPs
 */
export async function geoBlockMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const ip = getClientIp(request);

  // ── Skip localhost / private IPs in development ───────────────
  if (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    ip.startsWith('172.')
  ) {
    return;
  }

  // ── Check cache ───────────────────────────────────────────────
  const cached = ipCache.get(ip);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    if (cached.isBlocked) {
      return sendBlockedResponse(reply, ip);
    }
    return;
  }

  try {
    const { countryCode, isProxy, isHosting } = await checkIpLocation(ip);

    const isBangladesh = countryCode === 'BD';
    const isVpnOrProxy = isProxy || isHosting;

    // Block if: not Bangladesh, OR using VPN/proxy
    const shouldBlock = !isBangladesh || isVpnOrProxy;

    // Cache the result
    ipCache.set(ip, {
      country: countryCode,
      isBlocked: shouldBlock,
      ts: Date.now(),
    });

    if (shouldBlock) {
      return sendBlockedResponse(reply, ip);
    }
  } catch (error) {
    // On geo-check failure, allow the request (fail open)
    // This prevents legitimate users being blocked due to API failures
    console.warn(`[GeoBlock] IP check failed for ${ip}:`, error);
    return;
  }
}

function sendBlockedResponse(reply: FastifyReply, ip: string): void {
  reply.status(403).send({
    success: false,
    blocked: true,
    message: 'একাত্তর শুধুমাত্র বাংলাদেশের জন্য। 🇧🇩',
    messageEn: 'Ekattore is only available in Bangladesh.',
    code: 'GEO_BLOCKED',
    ip,
  });
}
