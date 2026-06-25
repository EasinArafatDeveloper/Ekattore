import mongoose, { Document, Schema } from 'mongoose';

export type MediaType = 'image' | 'video' | 'gif';
export type PostVisibility = 'public' | 'friends' | 'private';

export interface IMedia {
  url: string;
  type: MediaType;
  publicId?: string;
  thumbnail?: string;
  width?: number;
  height?: number;
}

export interface IComment extends Document {
  _id: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  likes: mongoose.Types.ObjectId[];
  replies: IComment[];
  createdAt: Date;
}

export interface IPost extends Document {
  _id: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  language: 'bn' | 'en' | 'mixed';
  media: IMedia[];
  likes: mongoose.Types.ObjectId[];
  reactions: { userId: mongoose.Types.ObjectId; type: string }[];
  comments: IComment[];
  shares: number;
  sharedFrom?: mongoose.Types.ObjectId;
  visibility: PostVisibility;
  isEdited: boolean;
  isAvatarUpdate?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<IMedia>({
  url: { type: String, required: true },
  type: { type: String, enum: ['image', 'video', 'gif'], required: true },
  publicId: String,
  thumbnail: String,
  width: Number,
  height: Number,
});

const commentSchema = new Schema<IComment>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 2000 },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    replies: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
  },
  { timestamps: true }
);

const postSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, maxlength: 5000, default: '' },
    language: {
      type: String,
      enum: ['bn', 'en', 'mixed'],
      default: 'bn',
    },
    media: [mediaSchema],
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reactions: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        type: { type: String, enum: ['like', 'love', 'haha', 'wow', 'sad', 'angry'], required: true }
      }
    ],
    comments: [commentSchema],
    shares: { type: Number, default: 0 },
    sharedFrom: { type: Schema.Types.ObjectId, ref: 'Post' },
    visibility: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'public',
    },
    isEdited: { type: Boolean, default: false },
    isAvatarUpdate: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

// Indexes for feed query performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ visibility: 1, createdAt: -1 });
postSchema.index({ content: 'text' }, { language_override: 'none' });

export const Post = mongoose.model<IPost>('Post', postSchema);
export const Comment = mongoose.model<IComment>('Comment', commentSchema);
