import { randomUUID } from 'node:crypto';

const api = process.env.API_URL || 'http://127.0.0.1:3000/api';
const title = `Smoke test ${randomUUID()}`;
let token;
let trackId;

function expectStatus(response, expected, step) {
  if (response.status !== expected) throw new Error(`${step}: expected HTTP ${expected}, received ${response.status}`);
}

function makeSilentWav() {
  const samples = 8000;
  const dataSize = samples * 2;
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

try {
  const unauthorized = await fetch(`${api}/tracks?page=1&limit=5`);
  expectStatus(unauthorized, 401, 'unauthenticated library');

  const retiredLogin = await fetch(`${api}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@example.com', password: 'Demo1234!' }),
  });
  expectStatus(retiredLogin, 401, 'replaced demo account');

  const login = await fetch(`${api}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'syrine@example.com', password: 'Syrine1234!' }),
  });
  expectStatus(login, 200, 'demo login');
  token = (await login.json()).token;
  const headers = { Authorization: `Bearer ${token}` };

  const demoListResponse = await fetch(`${api}/tracks?page=1&limit=5`, { headers });
  expectStatus(demoListResponse, 200, 'demo library');
  const demoList = await demoListResponse.json();
  const demoTrack = demoList.items.find((item) => item.title === 'Accord de Syrine');
  if (!demoTrack) throw new Error('Syrine library: seeded demonstration track is missing');
  const demoAudio = await fetch(`${api}/tracks/${demoTrack._id}/audio`, { headers });
  expectStatus(demoAudio, 200, 'demo playback');
  if (!demoAudio.headers.get('content-type')?.startsWith('audio/wav') || (await demoAudio.arrayBuffer()).byteLength < 40000) {
    throw new Error('demo playback: seeded audio file is invalid');
  }

  const profile = await fetch(`${api}/users/me`, { headers });
  expectStatus(profile, 200, 'profile read');
  const currentProfile = await profile.json();
  const profileUpdate = await fetch(`${api}/users/me`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: currentProfile.name }),
  });
  expectStatus(profileUpdate, 200, 'profile update');

  const form = new FormData();
  form.append('audio', new Blob([makeSilentWav()], { type: 'audio/wav' }), 'smoke-tone.wav');
  form.append('title', title);
  const upload = await fetch(`${api}/tracks`, { method: 'POST', headers, body: form });
  expectStatus(upload, 201, 'audio upload');
  trackId = (await upload.json())._id;

  const listingResponse = await fetch(`${api}/tracks?page=1&limit=5`, { headers });
  expectStatus(listingResponse, 200, 'paginated list');
  const listing = await listingResponse.json();
  if (!listing.items.some((item) => item._id === trackId) || listing.page !== 1 || listing.limit !== 5) {
    throw new Error('paginated list: uploaded track or page parameters are missing');
  }

  const audioResponse = await fetch(`${api}/tracks/${trackId}/audio`, { headers });
  expectStatus(audioResponse, 200, 'authenticated audio read');
  const audio = await audioResponse.arrayBuffer();
  if (!audioResponse.headers.get('content-type')?.startsWith('audio/wav') || audio.byteLength !== 16044) {
    throw new Error('authenticated audio read: invalid type or byte count');
  }

  const remove = await fetch(`${api}/tracks/${trackId}`, { method: 'DELETE', headers });
  expectStatus(remove, 204, 'audio deletion');
  trackId = undefined;

  const health = await fetch(`${api}/health`);
  expectStatus(health, 200, 'health check');
  console.log('Smoke test passed: Syrine login, replaced demo account, seeded audio, profile read/update, protected library, upload, pagination, audio read, deletion, health.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (token && trackId) {
    await fetch(`${api}/tracks/${trackId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }
}
