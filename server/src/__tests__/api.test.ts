import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import app from '../index';
import { getJwtSecret } from '../config/env';

describe('WebCraft Studio Backend Security & API Contracts', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  it('GET /api/health returns 200 ok with strict CSP headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['content-security-policy']).toBeTruthy();
  });

  it('rejects invalid /api/auth/register payloads via express-validator (400)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid /api/auth/login payloads via express-validator (400)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bad', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('protects /api/projects, /api/assets, and /api/forms GET with 401 when unauthenticated', async () => {
    const [pRes, aRes, fRes] = await Promise.all([
      request(app).get('/api/projects'),
      request(app).get('/api/assets'),
      request(app).get('/api/forms'),
    ]);
    expect(pRes.status).toBe(401);
    expect(aRes.status).toBe(401);
    expect(fRes.status).toBe(401);
  });

  it('rejects public /api/forms/:projectId when fields are empty or ID is invalid (400)', async () => {
    const emptyRes = await request(app).post('/api/forms/507f1f77bcf86cd799439011').send({ fields: [] });
    expect(emptyRes.status).toBe(400);

    const badIdRes = await request(app)
      .post('/api/forms/not-a-valid-id')
      .send({ fields: [{ label: 'Name', name: 'name', type: 'text', value: 'Hi' }] });
    expect(badIdRes.status).toBe(400);
  });

  it('enforces strong JWT_SECRET when NODE_ENV=production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    expect(() => getJwtSecret()).toThrow(/FATAL: JWT_SECRET/);

    process.env.JWT_SECRET = 'short';
    expect(() => getJwtSecret()).toThrow(/FATAL: JWT_SECRET/);

    process.env.JWT_SECRET = 'super-strong-production-secret-12345';
    expect(getJwtSecret()).toBe('super-strong-production-secret-12345');
  });
});
