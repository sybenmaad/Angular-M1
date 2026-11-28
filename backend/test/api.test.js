import { randomBytes } from 'node:crypto';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.JWT_SECRET ||= randomBytes(48).toString('base64url');
const { app } = await import('../src/app.js');

describe('API contract without a database', () => {
  it('reports service health while clearly marking MongoDB disconnected', async () => {
    const response = await request(app).get('/api/health').expect(200);
    assert.equal(response.body.status, 'ok');
    assert.equal(response.body.database, 'disconnected');
  });

  it('rejects unauthenticated access to a user library', async () => {
    const response = await request(app).get('/api/tracks?page=1&limit=5').expect(401);
    assert.match(response.body.message, /Connexion requise/);
  });

  it('rejects an invalid bearer token without querying MongoDB', async () => {
    const response = await request(app).get('/api/users/me').set('Authorization', 'Bearer invalid-token').expect(401);
    assert.match(response.body.message, /session a expiré/);
  });

  it('validates a registration payload before trying to access the database', async () => {
    const response = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short' }).expect(422);
    assert.match(response.body.message, /Vérifiez/);
  });

  it('returns a JSON 404 for unknown API endpoints', async () => {
    const response = await request(app).get('/api/not-a-route').expect(404);
    assert.match(response.body.message, /introuvable/);
  });
});
