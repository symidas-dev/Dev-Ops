const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

function createPatientsRouter(db) {
  const router = express.Router();

  router.get('/patients', requireAuth, (req, res) => {
    const q = (req.query.q || '').trim();
    const patients = q
      ? db
          .prepare(
            'SELECT * FROM patients WHERE active = 1 AND (name LIKE ? OR contact LIKE ?) ORDER BY id DESC'
          )
          .all(`%${q}%`, `%${q}%`)
      : db.prepare('SELECT * FROM patients WHERE active = 1 ORDER BY id DESC').all();

    res.render('patients', {
      title: 'Patients — Hospital Management',
      user: req.session.user,
      patients,
      q,
      error: null,
    });
  });

  router.post('/patients', requireAuth, requireRole('Admin', 'Receptionist'), (req, res) => {
    const { name, date_of_birth, contact, address } = req.body || {};
    if (!name || !date_of_birth || !contact || !address) {
      const patients = db.prepare('SELECT * FROM patients WHERE active = 1 ORDER BY id DESC').all();
      return res.status(400).render('patients', {
        title: 'Patients — Hospital Management',
        user: req.session.user,
        patients,
        q: '',
        error: 'All patient fields are required',
      });
    }

    db.prepare(
      'INSERT INTO patients (name, date_of_birth, contact, address) VALUES (?, ?, ?, ?)'
    ).run(name.trim(), date_of_birth.trim(), contact.trim(), address.trim());

    return res.redirect('/patients');
  });

  router.post(
    '/patients/:id/deactivate',
    requireAuth,
    requireRole('Admin', 'Receptionist'),
    (req, res) => {
      db.prepare('UPDATE patients SET active = 0 WHERE id = ?').run(Number(req.params.id));
      res.redirect('/patients');
    }
  );

  router.get('/api/patients', requireAuth, (req, res) => {
    const q = (req.query.q || '').trim();
    const patients = q
      ? db
          .prepare(
            'SELECT * FROM patients WHERE active = 1 AND (name LIKE ? OR contact LIKE ?) ORDER BY id DESC'
          )
          .all(`%${q}%`, `%${q}%`)
      : db.prepare('SELECT * FROM patients WHERE active = 1 ORDER BY id DESC').all();

    res.json({ patients });
  });

  router.get('/api/patients/:id', requireAuth, (req, res) => {
    const patient = db
      .prepare('SELECT * FROM patients WHERE id = ? AND active = 1')
      .get(Number(req.params.id));
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    return res.json({ patient });
  });

  router.post('/api/patients', requireAuth, requireRole('Admin', 'Receptionist'), (req, res) => {
    const { name, date_of_birth, contact, address } = req.body || {};
    if (!name || !date_of_birth || !contact || !address) {
      return res.status(400).json({ error: 'name, date_of_birth, contact, and address are required' });
    }

    const result = db
      .prepare('INSERT INTO patients (name, date_of_birth, contact, address) VALUES (?, ?, ?, ?)')
      .run(name.trim(), date_of_birth.trim(), contact.trim(), address.trim());

    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ patient });
  });

  router.put('/api/patients/:id', requireAuth, requireRole('Admin', 'Receptionist'), (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM patients WHERE id = ? AND active = 1').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const { name, date_of_birth, contact, address } = req.body || {};
    db.prepare(
      'UPDATE patients SET name = ?, date_of_birth = ?, contact = ?, address = ? WHERE id = ?'
    ).run(
      (name || existing.name).trim(),
      (date_of_birth || existing.date_of_birth).trim(),
      (contact || existing.contact).trim(),
      (address || existing.address).trim(),
      id
    );

    const updated = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
    return res.json({ patient: updated });
  });

  router.delete(
    '/api/patients/:id',
    requireAuth,
    requireRole('Admin', 'Receptionist'),
    (req, res) => {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM patients WHERE id = ? AND active = 1').get(id);
      if (!existing) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      db.prepare('UPDATE patients SET active = 0 WHERE id = ?').run(id);
      return res.json({ status: 'deactivated', id });
    }
  );

  return router;
}

module.exports = { createPatientsRouter };
