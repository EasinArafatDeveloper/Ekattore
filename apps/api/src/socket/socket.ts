import { Server, Socket } from 'socket.io';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.model';

interface SocketUser {
  userId: string;
  socketId: string;
}

const connectedUsers = new Map<string, string>(); // userId -> socketId

export function setupSocketIO(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // ── User Authentication ───────────────────────────────────────
    socket.on('authenticate', ({ userId }: { userId: string }) => {
      if (!userId) return;

      connectedUsers.set(userId, socket.id);
      socket.join(`user:${userId}`);

      console.log(`[Socket] User ${userId} authenticated`);

      socket.emit('authenticated', { userId });
    });

    // ── Disconnect ────────────────────────────────────────────────
    socket.on('disconnect', () => {
      for (const [userId, socketId] of connectedUsers.entries()) {
        if (socketId === socket.id) {
          connectedUsers.delete(userId);
          console.log(`[Socket] User ${userId} disconnected`);
          break;
        }
      }
    });

    // ── Post Events ───────────────────────────────────────────────
    socket.on('post:like', (data: { postId: string; userId: string }) => {
      socket.broadcast.emit('post:liked', data);
    });

    socket.on('post:comment', (data: { postId: string; comment: unknown }) => {
      socket.broadcast.emit('post:commented', data);
    });

    // ── Typing Indicator ──────────────────────────────────────────
    socket.on('typing:start', (data: { roomId: string; userId: string }) => {
      socket.to(data.roomId).emit('typing:start', data);
    });

    socket.on('typing:stop', (data: { roomId: string; userId: string }) => {
      socket.to(data.roomId).emit('typing:stop', data);
    });
  });
}

export function getConnectedUsers(): Map<string, string> {
  return connectedUsers;
}

export async function emitNotification(io: Server | undefined, notificationId: string | mongoose.Types.ObjectId) {
  if (!io) return;
  try {
    const notification = await Notification.findById(notificationId)
      .populate('sender', 'name username avatar isVerified')
      .lean();
    if (notification) {
      io.to(`user:${notification.recipient.toString()}`).emit('notification', notification);
    }
  } catch (err) {
    console.error('[Socket] Error emitting notification:', err);
  }
}
