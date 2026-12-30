const path = require('node:path');
const { createDatabase } = require('./db/database');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'hospital.db');

const db = createDatabase(DB_PATH);
const app = createApp({ db });

app.listen(PORT, () => {
  console.log(`Hospital Management App listening on http://localhost:${PORT}`);
});
