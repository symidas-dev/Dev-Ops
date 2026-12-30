const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Appointments Module & Double-Booking Prevention', () => {
  let db;
  let app;
  let patientId;
  let doctorId;

  before(async () => {
    db = createDatabase(':memory:');
    app = createApp({ db });

    const p = db
      .prepare('INSERT INTO patients (name, date_of_birth, contact, address) VALUES (?, ?, ?, ?)')
      .run('Ivan Horvat', '1988-03-12', 'ivan@mail.com', 'Zagreb');
    patientId = Number(p.lastInsertRowid);

    const d = db.prepare('SELECT id FROM doctors LIMIT 1').get();
    doctorId = d.id;
  });

  after(() => {
    db.close();
  });

  it('schedules an appointment, blocks double-booking (409), and allows rebooking after cancel', async () => {
    const recep = request.agent(app);
    await recep.post('/login').send({ username: 'receptionist', password: 'recep123' });

    const first = await recep.post('/api/appointments').send({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: '2026-05-10',
      appointment_time: '10:00',
      reason: 'Annual checkup',
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.appointment.status, 'scheduled');
    const apptId = first.body.appointment.id;

    const conflict = await recep.post('/api/appointments').send({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: '2026-05-10',
      appointment_time: '10:00',
      reason: 'Duplicate slot',
    });
    assert.equal(conflict.status, 409);

    const cancel = await recep
      .put(`/api/appointments/${apptId}`)
      .send({ status: 'cancelled' });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.appointment.status, 'cancelled');

    const rebook = await recep.post('/api/appointments').send({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: '2026-05-10',
      appointment_time: '10:00',
      reason: 'Rebooked slot',
    });
    assert.equal(rebook.status, 201);
  });

  it('allows Doctor to view their own appointments', async () => {
    const doc = request.agent(app);
    await doc.post('/login').send({ username: 'doctor', password: 'doctor123' });

    const res = await doc.get('/api/appointments');
    assert.equal(res.status, 200);
    assert.ok(res.body.appointments.length >= 1);
  });
});
