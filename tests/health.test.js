const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Hospital Management App — Scaffold & Health', () => {
  let db;
  let app;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });
  });

  after(() => {
    db.close();
  });

  it('GET /health returns 200 ok in under 2000ms', async () => {
    const start = Date.now();
    const res = await request(app).get('/health');
    const elapsed = Date.now() - start;

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.ok(typeof res.body.timestamp === 'string');
    assert.ok(elapsed < 2000, `Expected <2000ms, got ${elapsed}ms`);
  });

  it('GET / renders the Hospital Management landing page', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.match(res.text, /Hospital Management/);
  });

  it('creates all 5 required SQLite tables', () => {
    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((r) => r.name);

    for (const table of ['users', 'patients', 'doctors', 'appointments', 'medical_records']) {
      assert.ok(rows.includes(table), `Missing table: ${table}`);
    }
  });
});
