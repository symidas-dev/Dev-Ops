const bcrypt = require('bcryptjs');

function seedDefaultUsers(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) {
    return;
  }

  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)'
  );
  const insertDoctor = db.prepare(
    'INSERT INTO doctors (user_id, name, contact, specialization) VALUES (?, ?, ?, ?)'
  );

  const adminHash = bcrypt.hashSync(process.env.SEED_ADMIN_PASSWORD || 'admin123', 10);
  const recepHash = bcrypt.hashSync(process.env.SEED_RECEP_PASSWORD || 'recep123', 10);
  const doctorHash = bcrypt.hashSync(process.env.SEED_DOCTOR_PASSWORD || 'doctor123', 10);

  insertUser.run('admin', adminHash, 'Admin', 'System Administrator');
  insertUser.run('receptionist', recepHash, 'Receptionist', 'Front Desk Receptionist');
  const docResult = insertUser.run('doctor', doctorHash, 'Doctor', 'Dr. House');

  insertDoctor.run(docResult.lastInsertRowid, 'Dr. House', 'house@hospital.local', 'Diagnostics');
}

module.exports = { seedDefaultUsers };
