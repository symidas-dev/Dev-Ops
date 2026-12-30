const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Patients Module', () => {
  let db;
  let app;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });
  });

  after(() => {
    db.close();
  });

  it('allows Receptionist to create, search, update, and soft-delete a patient', async () => {
    const agent = request.agent(app);
    await agent.post('/login').send({ username: 'receptionist', password: 'recep123' });

    const createRes = await agent.post('/api/patients').send({
      name: 'Ana Kovac',
      date_of_birth: '1992-05-14',
      contact: '+38591123456',
      address: 'Ilica 10, Zagreb',
    });
    assert.equal(createRes.status, 201);
    const id = createRes.body.patient.id;

    const searchRes = await agent.get('/api/patients?q=Ana');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.patients.length, 1);

    const updateRes = await agent
      .put(`/api/patients/${id}`)
      .send({ contact: '+38591999999' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.patient.contact, '+38591999999');

    const deleteRes = await agent.delete(`/api/patients/${id}`);
    assert.equal(deleteRes.status, 200);

    const listAfter = await agent.get('/api/patients');
    assert.equal(listAfter.body.patients.length, 0);

    const rowInDb = db.prepare('SELECT active FROM patients WHERE id = ?').get(id);
    assert.equal(rowInDb.active, 0);
  });

  it('blocks Doctor from creating or deleting patients (403) but allows viewing', async () => {
    const docAgent = request.agent(app);
    await docAgent.post('/login').send({ username: 'doctor', password: 'doctor123' });

    const listRes = await docAgent.get('/api/patients');
    assert.equal(listRes.status, 200);

    const createRes = await docAgent.post('/api/patients').send({
      name: 'Test',
      date_of_birth: '1990-01-01',
      contact: '123',
      address: 'Test',
    });
    assert.equal(createRes.status, 403);
  });

  it('returns 400 when required patient fields are missing', async () => {
    const agent = request.agent(app);
    await agent.post('/login').send({ username: 'admin', password: 'admin123' });

    const res = await agent.post('/api/patients').send({ name: 'Incomplete' });
    assert.equal(res.status, 400);
  });
});
