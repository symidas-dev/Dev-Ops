const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { seedDefaultUsers } = require('./db/seed');
const { createAuthRouter } = require('./routes/auth');
const { createPatientsRouter } = require('./routes/patients');
const { createDoctorsRouter } = require('./routes/doctors');
const { createAppointmentsRouter } = require('./routes/appointments');
const { createMedicalRecordsRouter } = require('./routes/medicalRecords');
const { createMetrics } = require('./middleware/metrics');

function createApp({ db, seed = true }) {
  if (seed) {
    seedDefaultUsers(db);
  }

  const app = express();
  const { register, metricsMiddleware } = createMetrics();
  app.use(metricsMiddleware);

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(
    session({
      secret: process.env.SESSION_SECRET || 'dev-hospital-session-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax' },
    })
  );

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

  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  app.get('/', (req, res) => {
    res.render('index', { title: 'Hospital Management System' });
  });

  app.use(createAuthRouter(db));
  app.use(createPatientsRouter(db));
  app.use(createDoctorsRouter(db));
  app.use(createAppointmentsRouter(db));
  app.use(createMedicalRecordsRouter(db));

  return app;
}

module.exports = { createApp };
