import { Router } from 'express';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.get('/me', async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.sub).select('name email');
    if (!user) return res.status(401).json({ message: 'Compte introuvable.' });
    return res.json({ id: user.id, name: user.name, email: user.email });
  } catch (error) { return next(error); }
});

usersRouter.put('/me', async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2 || name.length > 80) return res.status(422).json({ message: 'Le nom doit contenir entre 2 et 80 caractères.' });
    const user = await User.findByIdAndUpdate(req.auth.sub, { name }, { new: true, runValidators: true }).select('name email');
    if (!user) return res.status(401).json({ message: 'Compte introuvable.' });
    return res.json({ id: user.id, name: user.name, email: user.email });
  } catch (error) { return next(error); }
});
