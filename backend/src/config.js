import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const directory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(directory, '../.env') });

const useInMemoryDb = process.env.USE_IN_MEMORY_DB === 'true' || !process.env.MONGODB_URI;
const configuredJwtSecret = process.env.JWT_SECRET;

export const config = {
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGODB_URI || '',
  useInMemoryDb,
  jwtSecret: configuredJwtSecret && configuredJwtSecret !== 'replace-with-a-long-random-secret'
    ? configuredJwtSecret
    : useInMemoryDb ? randomBytes(48).toString('base64url') : '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:4200',
  uploadDir: path.resolve(directory, '..', process.env.UPLOAD_DIR || 'uploads'),
  maxAudioBytes: Number(process.env.MAX_AUDIO_BYTES || 25 * 1024 * 1024),
};
