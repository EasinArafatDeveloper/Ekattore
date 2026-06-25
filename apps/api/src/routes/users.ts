import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.model';
import { Post } from '../models/Post.model';
import { Notification } from '../models/Notification.model';
import { authenticate, optionalAuth } from '../middleware/auth';
import { emitNotification } from '../socket/socket';

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  website: z.string().url().max(200).optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  preferredLanguage: z.enum(['bn', 'en']).optional(),
  avatar: z.string().url().optional(),
  coverPhoto: z.string().url().optional(),
  settings: z
    .object({
      profileVisibility: z.enum(['public', 'friends', 'private']).optional(),
      lowDataMode: z.boolean().optional(),
      notifications: z.boolean().optional(),
      darkMode: z.boolean().optional(),
    })
    .optional(),
});

export async function userRoutes(app: FastifyInstance): Promise<void> {
  // ── GET /api/users/search ───────────────────────────────────────
  app.get(
    '/search',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = request.query as { q?: string; page?: string };
      const q = query.q?.trim();
      if (!q || q.length < 2) {
        return reply.send({ success: true, data: { users: [] } });
      }
      const users = await User.find({
        $or: [
          { name: { $regex: q, $options: 'i' } },
          { username: { $regex: q, $options: 'i' } },
        ],
        isActive: true,
      })
        .select('name username avatar isVerified bio')
        .limit(20)
        .lean();
      return reply.send({ success: true, data: { users } });
    }
  );

  // ── GET /api/users/:username ─────────────────────────────────────
  app.get(
    '/:username',
    { preHandler: [optionalAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { username } = request.params as { username: string };
      const user = await User.findOne({ username })
        .select('-passwordHash -friendRequestsSent -friendRequestsReceived')
        .lean();

      if (!user) {
        return reply.status(404).send({
          success: false,
          message: 'ব্যবহারকারী পাওয়া যায়নি।',
          messageEn: 'User not found.',
        });
      }

      // Get post count
      const postCount = await Post.countDocuments({ author: user._id });

      let isFriend = false;
      let hasSentRequest = false;
      let hasReceivedRequest = false;
      let isFollowing = false;

      if (request.currentUser) {
        const curUser = await User.findById(request.currentUser.id);
        if (curUser) {
          const targetId = user._id.toString();
          isFriend = curUser.friends.some((f) => f.toString() === targetId);
          hasSentRequest = curUser.friendRequestsSent.some((f) => f.toString() === targetId);
          hasReceivedRequest = curUser.friendRequestsReceived.some((f) => f.toString() === targetId);
          isFollowing = user.followers.some((f: any) => f.toString() === request.currentUser!.id);
        }
      }

      return reply.send({
        success: true,
        data: {
          user: {
            ...user,
            followerCount: user.followers.length,
            followingCount: user.following.length,
            friendCount: user.friends.length,
            postCount,
            isFriend,
            hasSentRequest,
            hasReceivedRequest,
            isFollowing,
          },
        },
      });
    }
  );

  // ── GET /api/users/:username/posts ───────────────────────────────
  app.get(
    '/:username/posts',
    { preHandler: [optionalAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { username } = request.params as { username: string };
      const query = request.query as { page?: string; limit?: string };
      const page = Math.max(1, parseInt(query.page || '1'));
      const limit = Math.min(20, parseInt(query.limit || '10'));
      const skip = (page - 1) * limit;

      const user = await User.findOne({ username });
      if (!user) {
        return reply.status(404).send({ success: false });
      }

      const currentUserId = request.currentUser?.id;
      const isFriend = currentUserId
        ? user.friends.some((f) => f.toString() === currentUserId)
        : false;

      const visibilityFilter: string[] = ['public'];
      if (isFriend) visibilityFilter.push('friends');
      if (currentUserId === user._id.toString())
        visibilityFilter.push('private');

      const posts = await Post.find({
        author: user._id,
        visibility: { $in: visibilityFilter },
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

      return reply.send({
        success: true,
        data: { posts, page, hasMore: posts.length === limit },
      });
    }
  );

  // ── PUT /api/users/:id ───────────────────────────────────────────
  app.put(
    '/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };

      if (id !== request.currentUser?.id) {
        return reply.status(403).send({
          success: false,
          message: 'আপনার এই অনুমতি নেই।',
          messageEn: 'Forbidden.',
        });
      }

      const body = updateProfileSchema.safeParse(request.body);
      if (!body.success) {
        return reply.status(400).send({ success: false });
      }

      const oldUser = await User.findById(id);
      const isAvatarChanged = body.data.avatar && body.data.avatar !== oldUser?.avatar;

      const updated = await User.findByIdAndUpdate(
        id,
        { $set: body.data },
        { new: true }
      ).select('-passwordHash');

      if (isAvatarChanged && updated) {
        await Post.create({
          author: updated._id,
          content: '',
          media: [
            {
              url: body.data.avatar,
              type: 'image',
            },
          ],
          isAvatarUpdate: true,
          visibility: 'public',
        });
      }

      return reply.send({
        success: true,
        message: 'প্রোফাইল আপডেট হয়েছে।',
        messageEn: 'Profile updated.',
        data: { user: updated },
      });
    }
  );

  // ── PUT /api/users/:id/avatar ────────────────────────────────────
  app.put(
    '/:id/avatar',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      if (id !== request.currentUser?.id) {
        return reply.status(403).send({ success: false });
      }
      const body = request.body as { avatar: string };
      
      const oldUser = await User.findById(id);
      const isAvatarChanged = body.avatar && body.avatar !== oldUser?.avatar;

      const user = await User.findByIdAndUpdate(
        id,
        { avatar: body.avatar },
        { new: true }
      ).select('-passwordHash');

      if (isAvatarChanged && user) {
        await Post.create({
          author: user._id,
          content: '',
          media: [
            {
              url: body.avatar,
              type: 'image',
            },
          ],
          isAvatarUpdate: true,
          visibility: 'public',
        });
      }

      return reply.send({ success: true, data: { user } });
    }
  );

  // ── POST /api/users/:id/follow ───────────────────────────────────
  app.post(
    '/:id/follow',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const currentId = request.currentUser?.id as string;

      if (id === currentId) {
        return reply.status(400).send({
          success: false,
          message: 'নিজেকে follow করা যায় না।',
          messageEn: 'You cannot follow yourself.',
        });
      }

      const targetUser = await User.findById(id);
      const currentUser = await User.findById(currentId);

      if (!targetUser || !currentUser) {
        return reply.status(404).send({ success: false });
      }

      const targetId = new mongoose.Types.ObjectId(id);
      const meId = new mongoose.Types.ObjectId(currentId);

      const isFollowing = currentUser.following.some((f) => f.equals(targetId));

      if (isFollowing) {
        currentUser.following = currentUser.following.filter(
          (f) => !f.equals(targetId)
        );
        targetUser.followers = targetUser.followers.filter(
          (f) => !f.equals(meId)
        );
      } else {
        currentUser.following.push(targetId);
        targetUser.followers.push(meId);

        const newNotif = await Notification.create({
          recipient: targetUser._id,
          sender: meId,
          type: 'follow',
          referenceId: meId,
          referenceModel: 'User',
        });

        const io = (app as any).io;
        if (io) {
          await emitNotification(io, newNotif._id);
        }
      }

      await currentUser.save();
      await targetUser.save();

      return reply.send({
        success: true,
        data: {
          following: !isFollowing,
          followerCount: targetUser.followers.length,
        },
      });
    }
  );

  // ── POST /api/users/:id/friend-request ──────────────────────────
  app.post(
    '/:id/friend-request',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const currentId = request.currentUser?.id as string;

      if (id === currentId) {
        return reply.status(400).send({ success: false });
      }

      const targetUser = await User.findById(id);
      const currentUser = await User.findById(currentId);
      if (!targetUser || !currentUser) {
        return reply.status(404).send({ success: false });
      }

      const targetId = new mongoose.Types.ObjectId(id);
      const meId = new mongoose.Types.ObjectId(currentId);

      // Already friends
      if (currentUser.friends.some((f) => f.equals(targetId))) {
        return reply.status(409).send({
          success: false,
          message: 'আপনারা ইতিমধ্যে বন্ধু।',
          messageEn: 'Already friends.',
        });
      }

      // Accept if target has already sent a request to me
      if (currentUser.friendRequestsReceived.some((f) => f.equals(targetId))) {
        // Accept friend request
        currentUser.friends.push(targetId);
        targetUser.friends.push(meId);
        currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
          (f) => !f.equals(targetId)
        );
        targetUser.friendRequestsSent = targetUser.friendRequestsSent.filter(
          (f) => !f.equals(meId)
        );

        // Accept makes both follow each other automatically
        if (!currentUser.following.some((f) => f.equals(targetId))) {
          currentUser.following.push(targetId);
        }
        if (!targetUser.followers.some((f) => f.equals(meId))) {
          targetUser.followers.push(meId);
        }
        if (!targetUser.following.some((f) => f.equals(meId))) {
          targetUser.following.push(meId);
        }
        if (!currentUser.followers.some((f) => f.equals(targetId))) {
          currentUser.followers.push(targetId);
        }

        await currentUser.save();
        await targetUser.save();

        const newNotif = await Notification.create({
          recipient: targetUser._id,
          sender: meId,
          type: 'friend_accepted',
          referenceId: meId,
          referenceModel: 'User',
        });

        const io = (app as any).io;
        if (io) {
          await emitNotification(io, newNotif._id);
        }

        return reply.send({
          success: true,
          message: 'বন্ধুত্বের অনুরোধ গ্রহণ করা হয়েছে! 🤝',
          messageEn: 'Friend request accepted!',
          action: 'accepted',
        });
      }

      // Cancel/withdraw request if I already sent it
      if (currentUser.friendRequestsSent.some((f) => f.equals(targetId))) {
        currentUser.friendRequestsSent = currentUser.friendRequestsSent.filter(
          (f) => !f.equals(targetId)
        );
        targetUser.friendRequestsReceived = targetUser.friendRequestsReceived.filter(
          (f) => !f.equals(meId)
        );

        // Withdraw also unfollows the target automatically
        currentUser.following = currentUser.following.filter(
          (f) => !f.equals(targetId)
        );
        targetUser.followers = targetUser.followers.filter(
          (f) => !f.equals(meId)
        );

        await currentUser.save();
        await targetUser.save();

        // Remove the friend_request notification
        await Notification.findOneAndDelete({
          recipient: targetUser._id,
          sender: meId,
          type: 'friend_request',
        });

        return reply.send({
          success: true,
          message: 'বন্ধুত্বের অনুরোধ প্রত্যাহার করা হয়েছে।',
          messageEn: 'Friend request withdrawn.',
          action: 'withdrawn',
        });
      }

      // Otherwise, send new request
      currentUser.friendRequestsSent.push(targetId);
      targetUser.friendRequestsReceived.push(meId);

      // Sending request automatically makes me follow target (target gets new follower)
      if (!currentUser.following.some((f) => f.equals(targetId))) {
        currentUser.following.push(targetId);
      }
      if (!targetUser.followers.some((f) => f.equals(meId))) {
        targetUser.followers.push(meId);
      }

      await currentUser.save();
      await targetUser.save();

      const newNotif = await Notification.create({
        recipient: targetUser._id,
        sender: meId,
        type: 'friend_request',
        referenceId: meId,
        referenceModel: 'User',
      });

      const io = (app as any).io;
      if (io) {
        await emitNotification(io, newNotif._id);
      }

      return reply.send({
        success: true,
        message: 'বন্ধুত্বের অনুরোধ পাঠানো হয়েছে।',
        messageEn: 'Friend request sent.',
        action: 'sent',
      });
    }
  );

  // ── POST /api/users/:id/friend-request/decline ────────────────────
  app.post(
    '/:id/friend-request/decline',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const currentId = request.currentUser?.id as string;

      if (id === currentId) {
        return reply.status(400).send({ success: false });
      }

      const targetUser = await User.findById(id);
      const currentUser = await User.findById(currentId);
      if (!targetUser || !currentUser) {
        return reply.status(404).send({ success: false });
      }

      const targetId = new mongoose.Types.ObjectId(id);
      const meId = new mongoose.Types.ObjectId(currentId);

      // Remove request from arrays
      currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
        (f) => !f.equals(targetId)
      );
      targetUser.friendRequestsSent = targetUser.friendRequestsSent.filter(
        (f) => !f.equals(meId)
      );

      // Decline also unfollows the sender automatically (targetUser stop following me)
      targetUser.following = targetUser.following.filter(
        (f) => !f.equals(meId)
      );
      currentUser.followers = currentUser.followers.filter(
        (f) => !f.equals(targetId)
      );

      await currentUser.save();
      await targetUser.save();

      // Create decline notification to the sender
      const newNotif = await Notification.create({
        recipient: targetUser._id,
        sender: meId,
        type: 'friend_declined',
        referenceId: meId,
        referenceModel: 'User',
      });

      const io = (app as any).io;
      if (io) {
        await emitNotification(io, newNotif._id);
      }

      return reply.send({
        success: true,
        message: 'বন্ধুত্বের অনুরোধ বাতিল করা হয়েছে।',
        messageEn: 'Friend request declined.',
      });
    }
  );

  // ── GET /api/users/:id/friends ───────────────────────────────────
  app.get(
    '/:id/friends',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const user = await User.findById(id).populate(
        'friends',
        'name username avatar isVerified bio'
      );
      if (!user) {
        return reply.status(404).send({ success: false });
      }
      return reply.send({ success: true, data: { friends: user.friends } });
    }
  );

  // ── GET /api/users/suggestions ───────────────────────────────────
  app.get(
    '/suggestions/list',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const currentUser = await User.findById(request.currentUser?.id);
      if (!currentUser) return reply.status(404).send({ success: false });

      const excluded = [
        currentUser._id,
        ...currentUser.friends,
        ...currentUser.following,
        ...currentUser.friendRequestsSent,
        ...currentUser.friendRequestsReceived,
      ];

      const suggestions = await User.find({
        _id: { $nin: excluded },
        isActive: true,
      })
        .select('name username avatar isVerified bio')
        .limit(10)
        .lean();

      return reply.send({ success: true, data: { suggestions } });
    }
  );
}
