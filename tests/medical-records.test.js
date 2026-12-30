const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Medical Records & CSV Export (Doctor)', () => {
  let db;
  let app;
  let appointmentId;

  before(() => {
    db = createDatabase(':memory:');
    app = createApp({ db });

    const p = db
      .prepare('INSERT INTO patients (name, date_of_birth, contact, address) VALUES (?, ?, ?, ?)')
      .run('Marija Maric', '1995-07-22', 'marija@mail.com', 'Split');
    const d = db.prepare('SELECT id FROM doctors LIMIT 1').get();
    const a = db
      .prepare(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, status)
         VALUES (?, ?, '2026-05-12', '11:00', 'Checkup', 'scheduled')`
      )
      .run(Number(p.lastInsertRowid), d.id);
    appointmentId = Number(a.lastInsertRowid);
  });

  after(() => {
    db.close();
  });

  it('allows Doctor to record a visit, view records, and export CSV', async () => {
    const doc = request.agent(app);
    await doc.post('/login').send({ username: 'doctor', password: 'doctor123' });

    const createRes = await doc.post('/api/medical-records').send({
      appointment_id: appointmentId,
      visit_date: '2026-05-12',
      diagnosis: 'Seasonal allergy',
      notes: 'Prescribed antihistamine',
    });
    assert.equal(createRes.status, 201);

    const listRes = await doc.get('/api/medical-records');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.records.length, 1);

    const csvRes = await doc.get('/api/medical-records/export.csv');
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /id,visit_date,patient_name,doctor_name,diagnosis,notes/);
    assert.match(csvRes.text, /Seasonal allergy/);
  });

  it('blocks Receptionist from viewing, creating, or exporting medical records (403)', async () => {
    const recep = request.agent(app);
    await recep.post('/login').send({ username: 'receptionist', password: 'recep123' });

    assert.equal((await recep.get('/api/medical-records')).status, 403);
    assert.equal(
      (
        await recep.post('/api/medical-records').send({
          appointment_id: appointmentId,
          visit_date: '2026-05-12',
          diagnosis: 'X',
          notes: 'Y',
        })
      ).status,
      403
    );
    assert.equal((await recep.get('/api/medical-records/export.csv')).status, 403);
  });
});
