import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';

process.env.JWT_SECRET = randomBytes(48).toString('base64url');
const { default: mongoose } = await import('mongoose');
const { MongoMemoryServer } = await import('mongodb-memory-server');
const { app } = await import('../src/app.js');
const { Track } = await import('../src/models/Track.js');
const { config } = await import('../src/config.js');

let database;
let uploadedFile;

function makeWav() {
  const dataSize = 1600;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);
  return wav;
}

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri(), { dbName: 'sonora_integration' });
});

after(async () => {
  if (uploadedFile) await unlink(path.join(config.uploadDir, uploadedFile)).catch(() => {});
  await mongoose.disconnect();
  await database?.stop();
});

test('registration, profile, upload, pagination, owner-only audio and deletion work together', async () => {
  const ownerRegistration = await request(app).post('/api/auth/register').send({
    name: 'Syrine', email: 'syrine.integration@example.com', password: 'SyrineTest123!',
  }).expect(201);
  assert.equal(ownerRegistration.body.user.email, 'syrine.integration@example.com');
  assert.equal('password' in ownerRegistration.body.user, false);
  const ownerToken = ownerRegistration.body.token;
  const ownerHeaders = { Authorization: `Bearer ${ownerToken}` };

  const wrongLogin = await request(app).post('/api/auth/login').send({
    email: 'syrine.integration@example.com', password: 'incorrect-password',
  }).expect(401);
  assert.match(wrongLogin.body.message, /incorrect/);

  const profile = await request(app).get('/api/users/me').set(ownerHeaders).expect(200);
  assert.equal(profile.body.name, 'Syrine');
  const updatedProfile = await request(app).put('/api/users/me').set(ownerHeaders).send({ name: 'Syrine Martin' }).expect(200);
  assert.equal(updatedProfile.body.name, 'Syrine Martin');

  const invalidUpload = await request(app).post('/api/tracks').set(ownerHeaders)
    .field('title', 'Fichier invalide')
    .attach('audio', Buffer.from('not audio'), { filename: 'notes.txt', contentType: 'text/plain' })
    .expect(400);
  assert.match(invalidUpload.body.message, /Format audio/);

  const upload = await request(app).post('/api/tracks').set(ownerHeaders)
    .field('title', 'Note de Syrine')
    .attach('audio', makeWav(), { filename: 'note.wav', contentType: 'audio/wav' })
    .expect(201);
  const trackId = upload.body._id;
  uploadedFile = upload.body.storageName;

  const ownerList = await request(app).get('/api/tracks?page=1&limit=1').set(ownerHeaders).expect(200);
  assert.equal(ownerList.body.total, 1);
  assert.equal(ownerList.body.items[0]._id, trackId);
  assert.equal(ownerList.body.page, 1);
  assert.equal(ownerList.body.limit, 1);
  const matchingSearch = await request(app).get('/api/tracks?q=syrine').set(ownerHeaders).expect(200);
  assert.equal(matchingSearch.body.total, 1);
  assert.equal(matchingSearch.body.items[0]._id, trackId);
  const literalSearch = await request(app).get('/api/tracks?q=%5B').set(ownerHeaders).expect(200);
  assert.equal(literalSearch.body.total, 0);
  const noMatchSearch = await request(app).get('/api/tracks?q=absent').set(ownerHeaders).expect(200);
  assert.equal(noMatchSearch.body.total, 0);
  await request(app).get(`/api/tracks/${trackId}/audio`).set(ownerHeaders).expect(200).expect('Content-Type', /audio\/wav/);

  const otherRegistration = await request(app).post('/api/auth/register').send({
    name: 'Autre compte', email: 'other.integration@example.com', password: 'OtherTest123!',
  }).expect(201);
  const otherHeaders = { Authorization: `Bearer ${otherRegistration.body.token}` };
  const otherList = await request(app).get('/api/tracks?page=1&limit=5').set(otherHeaders).expect(200);
  assert.equal(otherList.body.total, 0);
  await request(app).get(`/api/tracks/${trackId}/audio`).set(otherHeaders).expect(404);
  await request(app).delete(`/api/tracks/${trackId}`).set(otherHeaders).expect(404);
  await request(app).delete(`/api/tracks/${trackId}`).set(ownerHeaders).expect(204);
});
