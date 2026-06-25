import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Post } from '../models/Post.model';
import { User } from '../models/User.model';
import { Notification } from '../models/Notification.model';
import { authenticate, optionalAuth } from '../middleware/auth';
import { emitNotification } from '../socket/socket';

const createPostSchema = z.object({
  content: z.string().max(5000).optional(),
  language: z.enum(['bn', 'en', 'mixed']).default('bn'),
  visibility: z.enum(['public', 'friends', 'private']).default('public'),
  media: z
    .array(
      z.object({
        url: z.string().url(),
        type: z.enum(['image', 'video', 'gif']),
        publicId: z.string().optional(),
        thumbnail: z.string().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
      })
    )
    .optional(),
});

const commentSchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function postRoutes(app: FastifyInstance): Promise<void> {
  // ── GET /api/posts/feed ─────────────────────────────────────────
  app.get(
    '/feed',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = request.query as { page?: string; limit?: string };
      const page = Math.max(1, parseInt(query.page || '1'));
      const limit = Math.min(20, parseInt(query.limit || '10'));
      const skip = (page - 1) * limit;

      const currentUser = await User.findById(request.currentUser?.id);
      if (!currentUser) {
        return reply.status(404).send({ success: false });
      }

      // Feed = posts from friends + following + own posts
      const feedUserIds = [
        currentUser._id,
        ...currentUser.friends,
        ...currentUser.following,
      ];

      const posts = await Post.find({
        author: { $in: feedUserIds },
        visibility: { $in: ['public', 'friends'] },
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', 'name username avatar isVerified')
        .populate({
          path: 'sharedFrom',
          populate: {
            path: 'author',
            select: 'name username avatar isVerified',
          },
        })
        .lean();

      const total = await Post.countDocuments({
        author: { $in: feedUserIds },
        visibility: { $in: ['public', 'friends'] },
      });

      return reply.send({
        success: true,
        data: {
          posts,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: page * limit < total,
          },
        },
      });
    }
  );

  // ── GET /api/posts/:id ──────────────────────────────────────────
  app.get(
    '/:id',
    { preHandler: [optionalAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return reply.status(400).send({ success: false, message: 'Invalid post ID' });
      }
      const post = await Post.findById(id)
        .populate('author', 'name username avatar isVerified')
        .populate('comments.author', 'name username avatar');
      if (!post) {
        return reply.status(404).send({
          success: false,
          message: 'পোস্টটি পাওয়া যায়নি।',
          messageEn: 'Post not found.',
        });
      }
      return reply.send({ success: true, data: { post } });
    }
  );

  // ── POST /api/posts ─────────────────────────────────────────────
  app.post(
    '/',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = createPostSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({
          success: false,
          message: 'পোস্ট তৈরি করা সম্ভব হয়নি।',
          messageEn: 'Invalid post data.',
          errors: body.error.flatten().fieldErrors,
        });
      }

      if (!body.data.content && !body.data.media?.length) {
        return reply.status(400).send({
          success: false,
          message: 'পোস্টে কিছু লিখুন অথবা ছবি দিন।',
          messageEn: 'Post must have content or media.',
        });
      }

      const post = new Post({
        author: request.currentUser?.id,
        content: body.data.content || '',
        language: body.data.language,
        visibility: body.data.visibility,
        media: body.data.media || [],
      });

      await post.save();
      await post.populate('author', 'name username avatar isVerified');

      return reply.status(201).send({
        success: true,
        message: 'পোস্ট সফলভাবে শেয়ার হয়েছে! 🎉',
        messageEn: 'Post shared successfully!',
        data: { post },
      });
    }
  );

  // ── PUT /api/posts/:id ──────────────────────────────────────────
  app.put(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const body = createPostSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ success: false });
      }

      const post = await Post.findOne({
        _id: id,
        author: request.currentUser?.id,
      });

      if (!post) {
        return reply.status(404).send({
          success: false,
          message: 'পোস্টটি পাওয়া যায়নি বা আপনার অনুমতি নেই।',
          messageEn: 'Post not found or insufficient permission.',
        });
      }

      post.content = body.data.content || post.content;
      post.language = body.data.language;
      post.visibility = body.data.visibility;
      post.isEdited = true;

      await post.save();

      return reply.send({
        success: true,
        message: 'পোস্ট আপডেট হয়েছে।',
        messageEn: 'Post updated.',
        data: { post },
      });
    }
  );

  // ── DELETE /api/posts/:id ───────────────────────────────────────
  app.delete(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const post = await Post.findOneAndDelete({
        _id: id,
        author: request.currentUser?.id,
      });
      if (!post) {
        return reply.status(404).send({
          success: false,
          message: 'পোস্টটি পাওয়া যায়নি।',
          messageEn: 'Post not found.',
        });
      }
      return reply.send({
        success: true,
        message: 'পোস্ট মুছে গেছে।',
        messageEn: 'Post deleted.',
      });
    }
  );

  // ── POST /api/posts/:id/like ────────────────────────────────────
  app.post(
    '/:id/like',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const userId = new mongoose.Types.ObjectId(request.currentUser?.id);
      const { type } = (request.body || {}) as { type?: string };
      const reactionType = type && ['like', 'love', 'haha', 'wow', 'sad', 'angry'].includes(type) ? type : 'like';

      const post = await Post.findById(id);
      if (!post) {
        return reply.status(404).send({ success: false });
      }

      if (!post.reactions) {
        post.reactions = [];
      }

      const existingIndex = post.reactions.findIndex((r) => r.userId.equals(userId));
      let isLiked = false;

      if (existingIndex > -1) {
        const existingReaction = post.reactions[existingIndex];
        if (existingReaction.type === reactionType) {
          // Double tap same reaction: remove it (unlike)
          post.reactions.splice(existingIndex, 1);
          post.likes = post.likes.filter((lid) => !lid.equals(userId));
          isLiked = false;
        } else {
          // Change reaction type
          existingReaction.type = reactionType;
          isLiked = true;
        }
      } else {
        // Add new reaction
        post.reactions.push({ userId, type: reactionType });
        if (!post.likes.some((lid) => lid.equals(userId))) {
          post.likes.push(userId);
        }
        isLiked = true;

        // Send notification (don't notify yourself)
        if (post.author.toString() !== request.currentUser?.id) {
          const newNotif = await Notification.create({
            recipient: post.author,
            sender: userId,
            type: 'like_post',
            referenceId: post._id,
            referenceModel: 'Post',
          });

          // Emit socket event
          const io = (app as any).io;
          if (io) {
            await emitNotification(io, newNotif._id);
          }
        }
      }

      await post.save();

      return reply.send({
        success: true,
        data: {
          liked: isLiked,
          likesCount: post.likes.length,
          reactions: post.reactions,
        },
      });
    }
  );

  // ── POST /api/posts/:id/comment ─────────────────────────────────
  app.post(
    '/:id/comment',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const body = commentSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ success: false });
      }

      const post = await Post.findById(id);
      if (!post) {
        return reply.status(404).send({ success: false });
      }

      const comment = {
        _id: new mongoose.Types.ObjectId(),
        author: new mongoose.Types.ObjectId(request.currentUser?.id),
        content: body.data.content,
        likes: [],
        replies: [],
        createdAt: new Date(),
      };

      post.comments.push(comment as any);
      await post.save();

      // Notification
      if (post.author.toString() !== request.currentUser?.id) {
        const newNotif = await Notification.create({
          recipient: post.author,
          sender: request.currentUser?.id,
          type: 'comment',
          referenceId: post._id,
          referenceModel: 'Post',
        });

        // Emit socket event
        const io = (app as any).io;
        if (io) {
          await emitNotification(io, newNotif._id);
        }
      }

      return reply.status(201).send({
        success: true,
        message: 'মন্তব্য পাঠানো হয়েছে।',
        messageEn: 'Comment added.',
        data: { comment },
      });
    }
  );

  // ── POST /api/posts/:id/share ───────────────────────────────────
  app.post(
    '/:id/share',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const originalPost = await Post.findById(id);
      if (!originalPost) {
        return reply.status(404).send({ success: false });
      }

      // Increment share count on original
      originalPost.shares += 1;
      await originalPost.save();

      // Create new shared post
      const body = request.body as { content?: string };
      const sharedPost = new Post({
        author: request.currentUser?.id,
        content: body.content || '',
        language: originalPost.language,
        sharedFrom: originalPost._id,
        visibility: 'public',
      });

      await sharedPost.save();
      await sharedPost.populate('author', 'name username avatar');

      return reply.status(201).send({
        success: true,
        message: 'পোস্ট শেয়ার করা হয়েছে।',
        messageEn: 'Post shared.',
        data: { post: sharedPost },
      });
    }
  );
}
