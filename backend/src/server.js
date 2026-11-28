import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { access, stat, writeFile } from 'node:fs/promises';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from './app.js';
import { config } from './config.js';
import { User } from './models/User.js';
import { Track } from './models/Track.js';

function createDemoWav() {
  const sampleRate = 22050;
  const noteSeconds = 0.48;
  const frequencies = [261.63, 329.63, 392, 523.25];
  const samplesPerNote = Math.floor(sampleRate * noteSeconds);
  const sampleCount = samplesPerNote * frequencies.length;
  const dataSize = sampleCount * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);
  for (let index = 0; index < sampleCount; index += 1) {
    const localIndex = index % samplesPerNote;
    const edge = Math.min(localIndex / 500, (samplesPerNote - localIndex) / 1100, 1);
    const value = Math.round(Math.sin(2 * Math.PI * frequencies[Math.floor(index / samplesPerNote)] * localIndex / sampleRate) * 9500 * Math.max(edge, 0));
    wav.writeInt16LE(value, 44 + index * 2);
  }
  return wav;
}

async function seedDemoTrack(ownerId) {
  const exists = await Track.exists({ owner: ownerId, originalName: 'syrine-accord.wav' });
  if (exists) return;
  const storageName = 'syrine-accord-original.wav';
  const filePath = path.join(config.uploadDir, storageName);
  try { await access(filePath); }
  catch { await writeFile(filePath, createDemoWav(), { flag: 'wx' }).catch((error) => { if (error.code !== 'EEXIST') throw error; }); }
  const file = await stat(filePath);
  await Track.create({
    title: 'Accord de Syrine',
    originalName: 'syrine-accord.wav',
    storageName,
    mimeType: 'audio/wav',
    size: file.size,
    owner: ownerId,
  });
}

if (!config.useInMemoryDb && !config.mongoUri) {
  console.error('MONGODB_URI is missing. Add your MongoDB Atlas URI to backend/.env, or enable USE_IN_MEMORY_DB.');
  process.exit(1);
}
if (config.jwtSecret.length < 32) {
  console.error('JWT_SECRET must be a private random value of at least 32 characters in backend/.env.');
  process.exit(1);
}

let memoryServer;
let httpServer;
try {
  if (config.useInMemoryDb) {
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri(), { dbName: 'sonora_demo' });
    let demoUser = await User.findOne({ email: 'syrine@example.com' });
    if (!demoUser) {
      demoUser = await User.create({ name: 'Syrine', email: 'syrine@example.com', passwordHash: await bcrypt.hash('Syrine1234!', 12) });
    }
    await seedDemoTrack(demoUser._id);
    console.log('Local demo mode: MongoDB is temporary; Syrine presentation account is ready.');
  } else {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  }
  httpServer = app.listen(config.port, '127.0.0.1', () => console.log(`API listening on http://localhost:${config.port}`));
} catch (error) {
  console.error(config.useInMemoryDb ? 'Could not start the local MongoDB demo:' : 'Could not connect to MongoDB Atlas:', error.message);
  await memoryServer?.stop().catch(() => {});
  process.exit(1);
}

async function shutdown() {
  httpServer?.close();
  await mongoose.disconnect();
  await memoryServer?.stop();
  process.exit(0);
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
