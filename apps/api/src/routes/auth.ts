import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.model';
import { authenticate } from '../middleware/auth';

// ── Validation Schemas ─────────────────────────────────────────────
const registerSchema = z.object({
  name: z.string().min(2).max(100),
  username: z.string().min(3).max(30).regex(/^[a-z0-9._]+$/),
  phone: z.string().regex(/^\+880[0-9]{10}$/, {
    message: 'Phone number must be a valid Bangladeshi number (+880XXXXXXXXXX)',
  }),
  password: z.string().min(8).max(100),
  preferredLanguage: z.enum(['bn', 'en']).default('bn'),
});

const loginSchema = z.object({
  phone: z.string().regex(/^\+880[0-9]{10}$/),
  password: z.string(),
});

// ── Helper: Generate Tokens ────────────────────────────────────────
function generateTokens(
  app: FastifyInstance,
  payload: { id: string; username: string; phone: string }
) {
  const accessToken = app.jwt.sign(payload, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
  const refreshToken = app.jwt.sign(
    { id: payload.id },
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
  return { accessToken, refreshToken };
}

// ── Routes ─────────────────────────────────────────────────────────
export async function authRoutes(app: FastifyInstance): Promise<void> {
  // POST /api/auth/register
  app.post(
    '/register',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = registerSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({
          success: false,
          message: 'তথ্য সঠিক নয়।',
          messageEn: 'Invalid registration data.',
          errors: body.error.flatten().fieldErrors,
        });
      }

      const { name, username, phone, password, preferredLanguage } = body.data;

      // Check existing user
      const existingUser = await User.findOne({
        $or: [{ phone }, { username }],
      });

      if (existingUser) {
        const field = existingUser.phone === phone ? 'phone' : 'username';
        return reply.status(409).send({
          success: false,
          message:
            field === 'phone'
              ? 'এই ফোন নম্বর দিয়ে আগে থেকেই অ্যাকাউন্ট আছে।'
              : 'এই username ইতিমধ্যে ব্যবহার হয়েছে।',
          messageEn:
            field === 'phone'
              ? 'An account with this phone number already exists.'
              : 'This username is already taken.',
          field,
        });
      }

      // Create user — password will be hashed by pre-save hook
      const user = new User({
        name,
        username,
        phone,
        passwordHash: password,
        preferredLanguage,
      });

      await user.save();

      const { accessToken, refreshToken } = generateTokens(app, {
        id: user._id.toString(),
        username: user.username,
        phone: user.phone,
      });

      reply.setCookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60, // 7 days
        path: '/',
      });

      return reply.status(201).send({
        success: true,
        message: 'অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে! 🎉',
        messageEn: 'Account created successfully!',
        data: {
          accessToken,
          user: {
            id: user._id,
            username: user.username,
            name: user.name,
            phone: user.phone,
            avatar: user.avatar,
            preferredLanguage: user.preferredLanguage,
          },
        },
      });
    }
  );

  // POST /api/auth/login
  app.post('/login', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = loginSchema.safeParse(request.body);
    if (!body.success) {
      return reply.status(400).send({
        success: false,
        message: 'ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়।',
        messageEn: 'Invalid credentials.',
      });
    }

    const { phone, password } = body.data;

    const user = await User.findOne({ phone }).select('+passwordHash');
    if (!user) {
      return reply.status(401).send({
        success: false,
        message: 'ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়।',
        messageEn: 'Invalid phone number or password.',
      });
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      return reply.status(401).send({
        success: false,
        message: 'ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়।',
        messageEn: 'Invalid phone number or password.',
      });
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    const { accessToken, refreshToken } = generateTokens(app, {
      id: user._id.toString(),
      username: user.username,
      phone: user.phone,
    });

    reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return reply.send({
      success: true,
      message: 'স্বাগতম! 🇧🇩',
      messageEn: 'Welcome back!',
      data: {
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          name: user.name,
          phone: user.phone,
          avatar: user.avatar,
          coverPhoto: user.coverPhoto,
          bio: user.bio,
          preferredLanguage: user.preferredLanguage,
          settings: user.settings,
        },
      },
    });
  });

  // POST /api/auth/refresh
  app.post('/refresh', async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.cookies.refreshToken;
    if (!token) {
      return reply.status(401).send({
        success: false,
        message: 'আবার লগইন করুন।',
        messageEn: 'Please login again.',
      });
    }

    try {
      const payload = app.jwt.verify<{ id: string }>(token);
      const user = await User.findById(payload.id);
      if (!user) {
        return reply.status(401).send({
          success: false,
          message: 'ব্যবহারকারী পাওয়া যায়নি।',
          messageEn: 'User not found.',
        });
      }

      const { accessToken } = generateTokens(app, {
        id: user._id.toString(),
        username: user.username,
        phone: user.phone,
      });

      return reply.send({ success: true, data: { accessToken } });
    } catch {
      return reply.status(401).send({
        success: false,
        message: 'Session মেয়াদ শেষ। আবার লগইন করুন।',
        messageEn: 'Session expired. Please login again.',
      });
    }
  });

  // POST /api/auth/logout
  app.post(
    '/logout',
    { preHandler: [authenticate] },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      reply.clearCookie('refreshToken', { path: '/' });
      return reply.send({
        success: true,
        message: 'সফলভাবে লগআউট হয়েছে।',
        messageEn: 'Logged out successfully.',
      });
    }
  );

  // GET /api/auth/me — Get current user
  app.get(
    '/me',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = await User.findById(request.currentUser?.id).select(
        '-passwordHash'
      );
      if (!user) {
        return reply.status(404).send({
          success: false,
          message: 'ব্যবহারকারী পাওয়া যায়নি।',
          messageEn: 'User not found.',
        });
      }
      return reply.send({ success: true, data: { user } });
    }
  );
}
