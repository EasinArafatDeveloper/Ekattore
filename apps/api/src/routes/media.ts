import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import multipart from '@fastify/multipart';
import { v2 as cloudinary } from 'cloudinary';
import { authenticate } from '../middleware/auth';
import path from 'path';
import fs from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';

const pump = promisify(pipeline);

const isCloudinaryConfigured = 
  process.env.CLOUDINARY_CLOUD_NAME && 
  process.env.CLOUDINARY_CLOUD_NAME !== 'your-cloud-name' &&
  process.env.CLOUDINARY_API_KEY && 
  process.env.CLOUDINARY_API_KEY !== 'your-api-key';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function mediaRoutes(app: FastifyInstance): Promise<void> {
  await app.register(multipart, {
    limits: {
      fileSize: 100 * 1024 * 1024, // 100MB limit
      files: 4,
    },
  });

  // ── POST /api/media/upload ──────────────────────────────────────
  app.post(
    '/upload',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parts = request.files();
      const uploaded: Array<{
        url: string;
        type: string;
        publicId: string;
        width?: number;
        height?: number;
      }> = [];

      for await (const file of parts) {
        const allowedTypes = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'video/mp4',
          'video/webm',
        ];

        if (!allowedTypes.includes(file.mimetype)) {
          return reply.status(400).send({
            success: false,
            message: 'এই ধরনের ফাইল গ্রহণযোগ্য নয়।',
            messageEn: 'File type not allowed.',
          });
        }

        const isVideo = file.mimetype.startsWith('video/');
        let result: { secure_url: string; public_id: string; width?: number; height?: number };

        if (isCloudinaryConfigured) {
          result = await new Promise<{
            secure_url: string;
            public_id: string;
            width?: number;
            height?: number;
          }>((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
              {
                resource_type: isVideo ? 'video' : 'image',
                folder: 'ekattore/media',
                transformation: isVideo
                  ? [{ quality: 'auto' }]
                  : [{ quality: 'auto', fetch_format: 'auto' }],
              },
              (error, result) => {
                if (error) reject(error);
                else resolve(result!);
              }
            );

            file.file.pipe(uploadStream);
          });
        } else {
          // Local fallback: Save to Next.js public uploads folder
          const uploadDir = path.join(__dirname, '../../../web/public/uploads');
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }

          const filename = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${file.filename.replace(/\s+/g, '_')}`;
          const filePath = path.join(uploadDir, filename);

          const writeStream = fs.createWriteStream(filePath);
          await pump(file.file, writeStream);

          result = {
            secure_url: `http://localhost:3000/uploads/${filename}`,
            public_id: filename,
          };
        }

        uploaded.push({
          url: result.secure_url,
          type: isVideo ? 'video' : 'image',
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }

      return reply.send({
        success: true,
        message: 'ফাইল আপলোড সফল হয়েছে।',
        messageEn: 'File(s) uploaded successfully.',
        data: { media: uploaded },
      });
    }
  );

  // ── POST /api/media/avatar ──────────────────────────────────────
  app.post(
    '/avatar',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const file = await request.file();
      if (!file) {
        return reply.status(400).send({ success: false });
      }

      let result: { secure_url: string; public_id: string };

      if (isCloudinaryConfigured) {
        result = await new Promise<{ secure_url: string; public_id: string }>(
          (resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
              {
                resource_type: 'image',
                folder: 'ekattore/avatars',
                transformation: [
                  { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                  { quality: 'auto', fetch_format: 'auto' },
                ],
                public_id: `avatar_${request.currentUser?.id}`,
                overwrite: true,
              },
              (error, result) => {
                if (error) reject(error);
                else resolve(result!);
              }
            );
            file.file.pipe(uploadStream);
          }
        );
      } else {
        // Local fallback: Save avatar to Next.js public uploads folder
        const uploadDir = path.join(__dirname, '../../../web/public/uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filename = `avatar_${request.currentUser?.id}_${Date.now()}.png`;
        const filePath = path.join(uploadDir, filename);

        const writeStream = fs.createWriteStream(filePath);
        await pump(file.file, writeStream);

        result = {
          secure_url: `http://localhost:3000/uploads/${filename}`,
          public_id: filename,
        };
      }

      return reply.send({
        success: true,
        data: { url: result.secure_url, publicId: result.public_id },
      });
    }
  );
}
