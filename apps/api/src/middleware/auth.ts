import { FastifyRequest, FastifyReply } from 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    currentUser?: {
      id: string;
      username: string;
      phone: string;
    };
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    await request.jwtVerify();
    const payload = request.user as {
      id: string;
      username: string;
      phone: string;
    };
    request.currentUser = payload;
  } catch {
    reply.status(401).send({
      success: false,
      message: 'আপনি লগইন করেননি। আবার লগইন করুন।',
      messageEn: 'Unauthorized. Please login again.',
      code: 'UNAUTHORIZED',
    });
  }
}

export async function optionalAuth(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  try {
    const payload = await request.jwtDecode<{
      id: string;
      username: string;
      phone: string;
    }>();
    request.currentUser = payload;
  } catch {
    // Not authenticated — continue as guest
  }
}
