const express = require('express');
const bcrypt = require('bcryptjs');
const { requireAuth, requireRole } = require('../middleware/auth');

function createDoctorsRouter(db) {
  const router = express.Router();

  router.get('/doctors', requireAuth, (req, res) => {
    const doctors = db.prepare('SELECT * FROM doctors WHERE active = 1 ORDER BY id DESC').all();
    res.render('doctors', {
      title: 'Doctors — Hospital Management',
      user: req.session.user,
      doctors,
      error: null,
    });
  });

  router.post('/doctors', requireAuth, requireRole('Admin'), (req, res) => {
    const { name, contact, specialization } = req.body || {};
    if (!name || !contact || !specialization) {
      const doctors = db.prepare('SELECT * FROM doctors WHERE active = 1 ORDER BY id DESC').all();
      return res.status(400).render('doctors', {
        title: 'Doctors — Hospital Management',
        user: req.session.user,
        doctors,
        error: 'All doctor fields are required',
      });
    }

    db.prepare('INSERT INTO doctors (name, contact, specialization) VALUES (?, ?, ?)').run(
      name.trim(),
      contact.trim(),
      specialization.trim()
    );
    return res.redirect('/doctors');
  });

  router.post('/doctors/:id/deactivate', requireAuth, requireRole('Admin'), (req, res) => {
    db.prepare('UPDATE doctors SET active = 0, available = 0 WHERE id = ?').run(
      Number(req.params.id)
    );
    res.redirect('/doctors');
  });

  router.get('/api/doctors', requireAuth, (req, res) => {
    const { specialization, available } = req.query;
    let sql = 'SELECT * FROM doctors WHERE active = 1';
    const params = [];

    if (specialization) {
      sql += ' AND specialization LIKE ?';
      params.push(`%${specialization.trim()}%`);
    }
    if (available === '1' || available === 'true') {
      sql += ' AND available = 1';
    }
    sql += ' ORDER BY id DESC';

    const doctors = db.prepare(sql).all(...params);
    res.json({ doctors });
  });

  router.post('/api/doctors', requireAuth, requireRole('Admin'), (req, res) => {
    const { name, contact, specialization, available = 1 } = req.body || {};
    if (!name || !contact || !specialization) {
      return res.status(400).json({ error: 'name, contact, and specialization are required' });
    }

    const result = db
      .prepare('INSERT INTO doctors (name, contact, specialization, available) VALUES (?, ?, ?, ?)')
      .run(name.trim(), contact.trim(), specialization.trim(), available ? 1 : 0);

    const doctor = db.prepare('SELECT * FROM doctors WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ doctor });
  });

  router.put('/api/doctors/:id', requireAuth, requireRole('Admin'), (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM doctors WHERE id = ? AND active = 1').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    const { name, contact, specialization, available } = req.body || {};
    db.prepare(
      'UPDATE doctors SET name = ?, contact = ?, specialization = ?, available = ? WHERE id = ?'
    ).run(
      (name || existing.name).trim(),
      (contact || existing.contact).trim(),
      (specialization || existing.specialization).trim(),
      available === undefined ? existing.available : available ? 1 : 0,
      id
    );

    const doctor = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    return res.json({ doctor });
  });

  router.delete('/api/doctors/:id', requireAuth, requireRole('Admin'), (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM doctors WHERE id = ? AND active = 1').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    db.prepare('UPDATE doctors SET active = 0, available = 0 WHERE id = ?').run(id);
    return res.json({ status: 'deactivated', id });
  });

  router.get('/api/users', requireAuth, requireRole('Admin'), (req, res) => {
    const users = db
      .prepare('SELECT id, username, role, full_name, active, created_at FROM users ORDER BY id')
      .all();
    res.json({ users });
  });

  router.post('/api/users', requireAuth, requireRole('Admin'), (req, res) => {
    const { username, password, role, full_name } = req.body || {};
    if (!username || !password || !role || !full_name) {
      return res
        .status(400)
        .json({ error: 'username, password, role, and full_name are required' });
    }

    if (!['Admin', 'Receptionist', 'Doctor'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const hash = bcrypt.hashSync(password, 10);
    try {
      const result = db
        .prepare('INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)')
        .run(username.trim(), hash, role, full_name.trim());

      const user = db
        .prepare('SELECT id, username, role, full_name, active FROM users WHERE id = ?')
        .get(result.lastInsertRowid);
      return res.status(201).json({ user });
    } catch (err) {
      return res.status(409).json({ error: 'Username already exists' });
    }
  });

  return router;
}

module.exports = { createDoctorsRouter };
