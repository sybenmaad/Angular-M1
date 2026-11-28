import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { tracksRouter } from './routes/tracks.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), authRouter);
app.use('/api/users', usersRouter);
app.use('/api/tracks', tracksRouter);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route API introuvable.' }));

app.use((error, _req, res, _next) => {
  if (error?.name === 'MulterError' && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'Le fichier dépasse la limite de 25 Mo.' });
  }
  if (error?.name === 'MulterError') return res.status(400).json({ message: 'Le formulaire audio est invalide.' });
  if (error?.message === 'Format audio non pris en charge.') return res.status(400).json({ message: error.message });
  if (error?.name === 'ValidationError') return res.status(422).json({ message: 'Les données envoyées sont invalides.' });
  if (error?.name === 'CastError') return res.status(400).json({ message: 'Identifiant invalide.' });
  if (error?.code === 11000) return res.status(409).json({ message: 'Un compte utilise déjà cette adresse e-mail.' });
  console.error('API error:', error?.message || 'Unknown error');
  return res.status(500).json({ message: 'Une erreur serveur est survenue.' });
});
