const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

function escapeCsv(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getRecordsForUser(db, user) {
  const baseQuery = `
    SELECT m.*, p.name AS patient_name, d.name AS doctor_name
    FROM medical_records m
    JOIN patients p ON p.id = m.patient_id
    JOIN doctors d ON d.id = m.doctor_id
  `;

  if (user.role === 'Doctor') {
    const doc = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(user.id);
    if (!doc) return [];
    return db.prepare(`${baseQuery} WHERE m.doctor_id = ? ORDER BY m.id DESC`).all(doc.id);
  }

  return db.prepare(`${baseQuery} ORDER BY m.id DESC`).all();
}

function createMedicalRecordsRouter(db) {
  const router = express.Router();

  router.get('/medical-records', requireAuth, requireRole('Admin', 'Doctor'), (req, res) => {
    const records = getRecordsForUser(db, req.session.user);
    const doc = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(req.session.user.id);
    const appointments = doc
      ? db
          .prepare(
            `SELECT a.id, p.name AS patient_name, a.appointment_date
             FROM appointments a JOIN patients p ON p.id = a.patient_id
             WHERE a.doctor_id = ? AND a.status != 'cancelled' ORDER BY a.id DESC`
          )
          .all(doc.id)
      : [];

    res.render('medical-records', {
      title: 'Medical Records — Hospital Management',
      user: req.session.user,
      records,
      appointments,
      error: null,
    });
  });

  router.post('/medical-records', requireAuth, requireRole('Doctor'), (req, res) => {
    const { appointment_id, visit_date, diagnosis, notes } = req.body || {};
    const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(appointment_id));
    if (!appt || !visit_date || !diagnosis || !notes) {
      return res.status(400).send('Invalid medical record data');
    }

    db.prepare(
      `INSERT INTO medical_records (appointment_id, patient_id, doctor_id, visit_date, diagnosis, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(appt.id, appt.patient_id, appt.doctor_id, visit_date, diagnosis.trim(), notes.trim());

    return res.redirect('/medical-records');
  });

  router.get('/api/medical-records', requireAuth, requireRole('Admin', 'Doctor'), (req, res) => {
    const records = getRecordsForUser(db, req.session.user);
    res.json({ records });
  });

  router.post('/api/medical-records', requireAuth, requireRole('Doctor'), (req, res) => {
    const { appointment_id, visit_date, diagnosis, notes } = req.body || {};
    if (!appointment_id || !visit_date || !diagnosis || !notes) {
      return res
        .status(400)
        .json({ error: 'appointment_id, visit_date, diagnosis, and notes are required' });
    }

    const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(appointment_id));
    if (!appt) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    const result = db
      .prepare(
        `INSERT INTO medical_records (appointment_id, patient_id, doctor_id, visit_date, diagnosis, notes)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(appt.id, appt.patient_id, appt.doctor_id, visit_date, diagnosis.trim(), notes.trim());

    const record = db
      .prepare('SELECT * FROM medical_records WHERE id = ?')
      .get(result.lastInsertRowid);
    return res.status(201).json({ record });
  });

  router.get(
    '/api/medical-records/export.csv',
    requireAuth,
    requireRole('Admin', 'Doctor'),
    (req, res) => {
      const records = getRecordsForUser(db, req.session.user);
      const header = 'id,visit_date,patient_name,doctor_name,diagnosis,notes';
      const lines = records.map((r) =>
        [
          escapeCsv(r.id),
          escapeCsv(r.visit_date),
          escapeCsv(r.patient_name),
          escapeCsv(r.doctor_name),
          escapeCsv(r.diagnosis),
          escapeCsv(r.notes),
        ].join(',')
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="medical-records.csv"');
      res.status(200).send([header, ...lines].join('\n'));
    }
  );

  return router;
}

module.exports = { createMedicalRecordsRouter };
