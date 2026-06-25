import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { Notification } from '../models/Notification.model';
import { authenticate } from '../middleware/auth';

export async function notificationRoutes(app: FastifyInstance): Promise<void> {
  // ── GET /api/notifications ──────────────────────────────────────
  app.get(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = request.query as { page?: string; unreadOnly?: string };
      const page = Math.max(1, parseInt(query.page || '1'));
      const limit = 20;
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {
        recipient: request.currentUser?.id,
      };
      if (query.unreadOnly === 'true') filter.isRead = false;

      const notifications = await Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'name username avatar')
        .lean();

      const unreadCount = await Notification.countDocuments({
        recipient: request.currentUser?.id,
        isRead: false,
      });

      return reply.send({
        success: true,
        data: { notifications, unreadCount },
      });
    }
  );

  // ── PUT /api/notifications/:id/read ────────────────────────────
  app.put(
    '/:id/read',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      await Notification.findOneAndUpdate(
        { _id: id, recipient: request.currentUser?.id },
        { isRead: true }
      );
      return reply.send({ success: true });
    }
  );

  // ── PUT /api/notifications/read-all ────────────────────────────
  app.put(
    '/read-all',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      await Notification.updateMany(
        { recipient: request.currentUser?.id, isRead: false },
        { isRead: true }
      );
      return reply.send({
        success: true,
        message: 'সব বিজ্ঞপ্তি পড়া হয়েছে চিহ্নিত করা হয়েছে।',
        messageEn: 'All notifications marked as read.',
      });
    }
  );

  // ── DELETE /api/notifications/:id ──────────────────────────────
  app.delete(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      await Notification.findOneAndDelete({
        _id: id,
        recipient: request.currentUser?.id,
      });
      return reply.send({ success: true });
    }
  );
}
