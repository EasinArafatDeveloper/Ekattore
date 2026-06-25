import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyJwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import { Server } from 'socket.io';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { connectDB } from './db/connection';
import { authRoutes } from './routes/auth';
import { postRoutes } from './routes/posts';
import { userRoutes } from './routes/users';
import { notificationRoutes } from './routes/notifications';
import { mediaRoutes } from './routes/media';
import { geoBlockMiddleware } from './middleware/geoblock';
import { setupSocketIO } from './socket/socket';

dotenv.config();

const PORT = parseInt(process.env.API_PORT || '3001');
const HOST = process.env.API_HOST || '0.0.0.0';

async function buildApp() {
  const app = Fastify({
    logger: {
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      },
    },
  });

  // ── Security & CORS ───────────────────────────────────────────────
  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: [
      process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      'http://localhost:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  });

  // ── Rate Limiting ─────────────────────────────────────────────────
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({
      success: false,
      message: 'অনেক বেশি request করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      messageEn: 'Too many requests. Please try again later.',
    }),
  });

  // ── JWT ───────────────────────────────────────────────────────────
  await app.register(fastifyJwt, {
    secret: process.env.JWT_ACCESS_SECRET || 'default-secret-change-this',
    cookie: {
      cookieName: 'accessToken',
      signed: false,
    },
  });

  await app.register(cookie);

  // ── Geo-Block Middleware ──────────────────────────────────────────
  if (process.env.GEO_BLOCK_ENABLED !== 'false') {
    app.addHook('onRequest', geoBlockMiddleware);
  }

  // ── Health Check ─────────────────────────────────────────────────
  app.get('/health', async () => ({
    status: 'ok',
    app: 'একাত্তর API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  }));

  // ── API Routes ────────────────────────────────────────────────────
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(postRoutes, { prefix: '/api/posts' });
  await app.register(userRoutes, { prefix: '/api/users' });
  await app.register(notificationRoutes, { prefix: '/api/notifications' });
  await app.register(mediaRoutes, { prefix: '/api/media' });

  // ── 404 Handler ──────────────────────────────────────────────────
  app.setNotFoundHandler((_, reply) => {
    reply.status(404).send({
      success: false,
      message: 'এই পথটি পাওয়া যায়নি।',
      messageEn: 'Route not found.',
    });
  });

  // ── Error Handler ─────────────────────────────────────────────────
  app.setErrorHandler((error, _, reply) => {
    const statusCode = error.statusCode || 500;
    reply.status(statusCode).send({
      success: false,
      message: error.message || 'কিছু একটা সমস্যা হয়েছে।',
      messageEn: 'Something went wrong.',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    });
  });

  return app;
}

async function main() {
  // ── Database Connection ───────────────────────────────────────────
  await connectDB();

  const app = await buildApp();

  // ── Socket.io ─────────────────────────────────────────────────────
  const io = new Server(app.server, {
    cors: {
      origin: [
        process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'http://localhost:3000',
      ],
      credentials: true,
    },
  });

  setupSocketIO(io);
  app.decorate('io', io);

  // ── Start Server ──────────────────────────────────────────────────
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`
╔═══════════════════════════════════════════╗
║  🇧🇩  একাত্তর API Server Started           ║
║       Port: ${PORT}                          ║
║       Env:  ${process.env.NODE_ENV || 'development'}               ║
╚═══════════════════════════════════════════╝
    `);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
