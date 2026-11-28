import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import { Track } from '../models/Track.js';
import { requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';

const audioTypes = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave',
  'audio/ogg', 'audio/flac', 'audio/x-flac', 'audio/mp4', 'audio/aac',
  'audio/webm', 'audio/3gpp', 'audio/3gpp2',
]);
const audioExtensions = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.webm', '.3gp', '.3g2']);

await mkdir(config.uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, file, callback) => callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: config.maxAudioBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    const valid = audioTypes.has(file.mimetype.toLowerCase()) && audioExtensions.has(path.extname(file.originalname).toLowerCase());
    callback(valid ? null : new Error('Format audio non pris en charge.'), valid);
  },
});

export const tracksRouter = Router();
tracksRouter.use(requireAuth);

tracksRouter.get('/', async (req, res, next) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 5;
    if (req.query.q !== undefined && typeof req.query.q !== 'string') {
      return res.status(400).json({ message: 'Le terme de recherche est invalide.' });
    }
    const query = (req.query.q || '').trim();
    if (query.length > 100) return res.status(400).json({ message: 'La recherche est limitée à 100 caractères.' });
    if (page < 1 || limit < 1 || limit > 50) return res.status(400).json({ message: 'Page ou taille de page invalide.' });
    const filter = { owner: req.auth.sub };
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escapedQuery, $options: 'i' } },
        { originalName: { $regex: escapedQuery, $options: 'i' } },
      ];
    }
    const [items, total] = await Promise.all([
      Track.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Track.countDocuments(filter),
    ]);
    return res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) { return next(error); }
});

tracksRouter.post('/', upload.single('audio'), async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    if (!req.file) return res.status(400).json({ message: 'Choisissez un fichier audio.' });
    if (title.length < 1 || title.length > 160) {
      await unlink(req.file.path).catch(() => {});
      return res.status(422).json({ message: 'Le titre est obligatoire et ne peut dépasser 160 caractères.' });
    }
    const track = await Track.create({
      title,
      originalName: path.basename(req.file.originalname),
      storageName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      owner: req.auth.sub,
    });
    return res.status(201).json(track);
  } catch (error) {
    if (req.file?.path) await unlink(req.file.path).catch(() => {});
    return next(error);
  }
});

tracksRouter.get('/:id/audio', async (req, res, next) => {
  try {
    const track = await Track.findOne({ _id: req.params.id, owner: req.auth.sub }).lean();
    if (!track) return res.status(404).json({ message: 'Piste introuvable.' });
    res.set({
      'Content-Type': track.mimeType,
      'Content-Length': String(track.size),
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(track.originalName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    const stream = createReadStream(path.join(config.uploadDir, track.storageName));
    stream.on('error', (error) => {
      if (!res.headersSent) next(error);
      else res.destroy(error);
    });
    return stream.pipe(res);
  } catch (error) { return next(error); }
});

tracksRouter.delete('/:id', async (req, res, next) => {
  try {
    const track = await Track.findOneAndDelete({ _id: req.params.id, owner: req.auth.sub });
    if (!track) return res.status(404).json({ message: 'Piste introuvable ou déjà supprimée.' });
    await unlink(path.join(config.uploadDir, track.storageName)).catch((error) => {
      if (error.code !== 'ENOENT') console.error('Could not remove audio file:', error.message);
    });
    return res.status(204).end();
  } catch (error) { return next(error); }
});
