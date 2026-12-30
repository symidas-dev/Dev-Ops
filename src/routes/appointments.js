const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

function hasDoubleBooking(db, doctorId, date, time, excludeId = null) {
  const row = excludeId
    ? db
        .prepare(
          `SELECT id FROM appointments
           WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ?
             AND status != 'cancelled' AND id != ?`
        )
        .get(doctorId, date, time, excludeId)
    : db
        .prepare(
          `SELECT id FROM appointments
           WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ?
             AND status != 'cancelled'`
        )
        .get(doctorId, date, time);

  return Boolean(row);
}

function getAppointmentsForUser(db, user) {
  const baseQuery = `
    SELECT a.*, p.name AS patient_name, d.name AS doctor_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN doctors d ON d.id = a.doctor_id
  `;

  if (user.role === 'Doctor') {
    const doc = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(user.id);
    if (!doc) return [];
    return db.prepare(`${baseQuery} WHERE a.doctor_id = ? ORDER BY a.id DESC`).all(doc.id);
  }

  return db.prepare(`${baseQuery} ORDER BY a.id DESC`).all();
}

function createAppointmentsRouter(db) {
  const router = express.Router();

  router.get('/appointments', requireAuth, (req, res) => {
    const appointments = getAppointmentsForUser(db, req.session.user);
    const patients = db.prepare('SELECT id, name FROM patients WHERE active = 1 ORDER BY name').all();
    const doctors = db
      .prepare('SELECT id, name, specialization FROM doctors WHERE active = 1 ORDER BY name')
      .all();

    res.render('appointments', {
      title: 'Appointments — Hospital Management',
      user: req.session.user,
      appointments,
      patients,
      doctors,
      error: null,
    });
  });

  router.post('/appointments', requireAuth, requireRole('Admin', 'Receptionist'), (req, res) => {
    const { patient_id, doctor_id, appointment_date, appointment_time, reason } = req.body || {};
    const renderError = (msg, status = 400) => {
      const appointments = getAppointmentsForUser(db, req.session.user);
      const patients = db.prepare('SELECT id, name FROM patients WHERE active = 1 ORDER BY name').all();
      const doctors = db
        .prepare('SELECT id, name, specialization FROM doctors WHERE active = 1 ORDER BY name')
        .all();
      return res.status(status).render('appointments', {
        title: 'Appointments — Hospital Management',
        user: req.session.user,
        appointments,
        patients,
        doctors,
        error: msg,
      });
    };

    if (!patient_id || !doctor_id || !appointment_date || !appointment_time || !reason) {
      return renderError('All appointment fields are required', 400);
    }

    if (hasDoubleBooking(db, Number(doctor_id), appointment_date, appointment_time)) {
      return renderError('Doctor already has an appointment at this date and time', 409);
    }

    db.prepare(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, status)
       VALUES (?, ?, ?, ?, ?, 'scheduled')`
    ).run(Number(patient_id), Number(doctor_id), appointment_date, appointment_time, reason.trim());

    return res.redirect('/appointments');
  });

  router.post(
    '/appointments/:id/status',
    requireAuth,
    requireRole('Admin', 'Receptionist', 'Doctor'),
    (req, res) => {
      const { status } = req.body || {};
      if (['scheduled', 'completed', 'cancelled'].includes(status)) {
        db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(
          status,
          Number(req.params.id)
        );
      }
      res.redirect('/appointments');
    }
  );

  router.get('/api/appointments', requireAuth, (req, res) => {
    const appointments = getAppointmentsForUser(db, req.session.user);
    res.json({ appointments });
  });

  router.post('/api/appointments', requireAuth, requireRole('Admin', 'Receptionist'), (req, res) => {
    const { patient_id, doctor_id, appointment_date, appointment_time, reason } = req.body || {};
    if (!patient_id || !doctor_id || !appointment_date || !appointment_time || !reason) {
      return res.status(400).json({
        error: 'patient_id, doctor_id, appointment_date, appointment_time, and reason are required',
      });
    }

    if (hasDoubleBooking(db, Number(doctor_id), appointment_date, appointment_time)) {
      return res
        .status(409)
        .json({ error: 'Doctor already has an appointment at this date and time' });
    }

    const result = db
      .prepare(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, status)
         VALUES (?, ?, ?, ?, ?, 'scheduled')`
      )
      .run(
        Number(patient_id),
        Number(doctor_id),
        appointment_date,
        appointment_time,
        reason.trim()
      );

    const appointment = db
      .prepare('SELECT * FROM appointments WHERE id = ?')
      .get(result.lastInsertRowid);
    return res.status(201).json({ appointment });
  });

  router.put(
    '/api/appointments/:id',
    requireAuth,
    requireRole('Admin', 'Receptionist', 'Doctor'),
    (req, res) => {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
      if (!existing) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      const { status, appointment_date, appointment_time, reason } = req.body || {};
      const nextStatus = status || existing.status;
      if (!['scheduled', 'completed', 'cancelled'].includes(nextStatus)) {
        return res.status(400).json({ error: 'Invalid appointment status' });
      }

      const nextDate = appointment_date || existing.appointment_date;
      const nextTime = appointment_time || existing.appointment_time;

      if (
        nextStatus !== 'cancelled' &&
        hasDoubleBooking(db, existing.doctor_id, nextDate, nextTime, id)
      ) {
        return res
          .status(409)
          .json({ error: 'Doctor already has an appointment at this date and time' });
      }

      db.prepare(
        'UPDATE appointments SET status = ?, appointment_date = ?, appointment_time = ?, reason = ? WHERE id = ?'
      ).run(nextStatus, nextDate, nextTime, (reason || existing.reason).trim(), id);

      const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
      return res.json({ appointment });
    }
  );

  return router;
}

module.exports = { createAppointmentsRouter };
