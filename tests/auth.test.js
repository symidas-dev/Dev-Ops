const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');
const { requireRole } = require('../src/middleware/auth');

describe('Authentication & RBAC', () => {
  let db;
  let app;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });
    app.get('/api/test-admin', requireRole('Admin'), (req, res) => {
      res.json({ ok: true });
    });
  });

  after(() => {
    db.close();
  });

  it('stores seeded passwords as bcrypt hashes (never plaintext)', () => {
    const admin = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('admin');
    assert.ok(admin);
    assert.notEqual(admin.password_hash, 'admin123');
    assert.match(admin.password_hash, /^\$2[aby]\$/);
  });

  it('rejects unauthenticated access to /api/me with 401 and redirects /dashboard', async () => {
    const apiRes = await request(app).get('/api/me');
    assert.equal(apiRes.status, 401);

    const htmlRes = await request(app).get('/dashboard').set('Accept', 'text/html');
    assert.equal(htmlRes.status, 302);
    assert.equal(htmlRes.headers.location, '/login');
  });

  it('returns 401 on invalid credentials', async () => {
    const res = await request(app)
      .post('/login')
      .send({ username: 'admin', password: 'wrong-password' });
    assert.equal(res.status, 401);
  });

  it('allows valid login, returns /api/me without password_hash, and enforces RBAC', async () => {
    const recepAgent = request.agent(app);
    const loginRes = await recepAgent
      .post('/login')
      .send({ username: 'receptionist', password: 'recep123' });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'Receptionist');

    const meRes = await recepAgent.get('/api/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.username, 'receptionist');
    assert.equal(meRes.body.user.password_hash, undefined);

    const forbiddenRes = await recepAgent.get('/api/test-admin');
    assert.equal(forbiddenRes.status, 403);

    const logoutRes = await recepAgent.post('/logout').set('Accept', 'application/json');
    assert.equal(logoutRes.status, 200);

    const afterLogout = await recepAgent.get('/api/me');
    assert.equal(afterLogout.status, 401);
  });

  it('allows Admin to access Admin-only routes', async () => {
    const adminAgent = request.agent(app);
    await adminAgent.post('/login').send({ username: 'admin', password: 'admin123' });

    const res = await adminAgent.get('/api/test-admin');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });
});
