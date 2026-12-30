const express = require('express');
const bcrypt = require('bcryptjs');
const { requireAuth } = require('../middleware/auth');

function createAuthRouter(db) {
  const router = express.Router();

  router.get('/login', (req, res) => {
    if (req.session && req.session.user) {
      return res.redirect('/dashboard');
    }
    return res.render('login', { title: 'Login — Hospital Management', error: null });
  });

  router.post('/login', (req, res) => {
    const { username, password } = req.body || {};
    const wantsJson = req.is('application/json') || req.accepts(['html', 'json']) === 'json';

    if (!username || !password) {
      if (wantsJson) {
        return res.status(400).json({ error: 'Username and password are required' });
      }
      return res.status(400).render('login', {
        title: 'Login — Hospital Management',
        error: 'Username and password are required',
      });
    }

    const user = db
      .prepare('SELECT id, username, password_hash, role, full_name, active FROM users WHERE username = ?')
      .get(username.trim());

    if (!user || !user.active || !bcrypt.compareSync(password, user.password_hash)) {
      if (wantsJson) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      return res.status(401).render('login', {
        title: 'Login — Hospital Management',
        error: 'Invalid credentials',
      });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
    };

    if (wantsJson) {
      return res.status(200).json({ user: req.session.user });
    }
    return res.redirect('/dashboard');
  });

  router.post('/logout', (req, res) => {
    const wantsJson = req.is('application/json') || req.accepts(['html', 'json']) === 'json';
    req.session.destroy(() => {
      if (wantsJson) {
        return res.status(200).json({ status: 'logged_out' });
      }
      return res.redirect('/login');
    });
  });

  router.get('/dashboard', requireAuth, (req, res) => {
    res.render('dashboard', {
      title: 'Dashboard — Hospital Management',
      user: req.session.user,
    });
  });

  router.get('/api/me', requireAuth, (req, res) => {
    res.status(200).json({ user: req.session.user });
  });

  return router;
}

module.exports = { createAuthRouter };
