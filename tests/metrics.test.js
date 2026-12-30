const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Observability & Prometheus /metrics', () => {
  let db;
  let app;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });
  });

  after(() => {
    db.close();
  });

  it('GET /metrics exposes http_requests_total and http_request_duration_seconds', async () => {
    await request(app).get('/health');
    const res = await request(app).get('/metrics');

    assert.equal(res.status, 200);
    assert.match(res.text, /http_requests_total/);
    assert.match(res.text, /http_request_duration_seconds/);
  });
});
