const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Doctors & Users Module (Admin)', () => {
  let db;
  let app;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });
  });

  after(() => {
    db.close();
  });

  it('allows Admin to create, filter, update, and soft-delete doctors', async () => {
    const admin = request.agent(app);
    await admin.post('/login').send({ username: 'admin', password: 'admin123' });

    const createRes = await admin.post('/api/doctors').send({
      name: 'Dr. Marko Horvat',
      contact: 'marko@hospital.local',
      specialization: 'Cardiology',
    });
    assert.equal(createRes.status, 201);
    const id = createRes.body.doctor.id;

    const filterRes = await admin.get('/api/doctors?specialization=Cardio&available=1');
    assert.equal(filterRes.status, 200);
    assert.equal(filterRes.body.doctors.length, 1);

    const updateRes = await admin.put(`/api/doctors/${id}`).send({ available: false });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.doctor.available, 0);

    const delRes = await admin.delete(`/api/doctors/${id}`);
    assert.equal(delRes.status, 200);

    const row = db.prepare('SELECT active, available FROM doctors WHERE id = ?').get(id);
    assert.equal(row.active, 0);
    assert.equal(row.available, 0);
  });

  it('allows Admin to create system users with hashed passwords and blocks Receptionist (403)', async () => {
    const admin = request.agent(app);
    await admin.post('/login').send({ username: 'admin', password: 'admin123' });

    const userRes = await admin.post('/api/users').send({
      username: 'recep2',
      password: 'secret',
      role: 'Receptionist',
      full_name: 'Second Receptionist',
    });
    assert.equal(userRes.status, 201);
    assert.equal(userRes.body.user.password_hash, undefined);

    const recep = request.agent(app);
    await recep.post('/login').send({ username: 'receptionist', password: 'recep123' });

    const forbiddenDoc = await recep.post('/api/doctors').send({
      name: 'Dr. X',
      contact: 'x@h.local',
      specialization: 'Neurology',
    });
    assert.equal(forbiddenDoc.status, 403);

    const forbiddenUsers = await recep.get('/api/users');
    assert.equal(forbiddenUsers.status, 403);
  });
});
