const path = require('node:path');
const express = require('express');

function createApp({ db }) {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  app.get('/health', (req, res) => {
    try {
      db.prepare('SELECT 1 AS ok').get();
      res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    } catch (err) {
      res.status(500).json({ status: 'error', error: err.message });
    }
  });

  app.get('/', (req, res) => {
    res.render('index', { title: 'Hospital Management System' });
  });

  return app;
}

module.exports = { createApp };
