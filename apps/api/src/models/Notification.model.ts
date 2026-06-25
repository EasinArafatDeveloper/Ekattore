import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'like_post'
  | 'like_comment'
  | 'comment'
  | 'reply'
  | 'friend_request'
  | 'friend_accepted'
  | 'friend_declined'
  | 'follow'
  | 'share'
  | 'mention';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  type: NotificationType;
  referenceId?: mongoose.Types.ObjectId;
  referenceModel?: 'Post' | 'Comment' | 'User';
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'like_post',
        'like_comment',
        'comment',
        'reply',
        'friend_request',
        'friend_accepted',
        'friend_declined',
        'follow',
        'share',
        'mention',
      ],
      required: true,
    },
    referenceId: Schema.Types.ObjectId,
    referenceModel: {
      type: String,
      enum: ['Post', 'Comment', 'User'],
    },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>(
  'Notification',
  notificationSchema
);
