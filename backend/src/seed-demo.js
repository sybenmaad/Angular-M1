import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { User } from './models/User.js';

if (!config.mongoUri) throw new Error('Add MONGODB_URI to backend/.env first.');
await mongoose.connect(config.mongoUri);
const email = 'syrine@example.com';
const passwordHash = await bcrypt.hash('Syrine1234!', 12);
let existing = await User.findOne({ email });
if (!existing) {
  existing = await User.findOne({ email: 'demo@example.com' });
  if (existing) {
    existing.email = email;
    existing.name = 'Syrine';
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log('Existing presentation account renamed to Syrine.');
  } else {
    await User.create({ name: 'Syrine', email, passwordHash });
    console.log('Syrine presentation account created.');
  }
} else {
  existing.name = 'Syrine';
  existing.passwordHash = passwordHash;
  await existing.save();
  console.log('Syrine presentation account is ready.');
}
await mongoose.disconnect();
