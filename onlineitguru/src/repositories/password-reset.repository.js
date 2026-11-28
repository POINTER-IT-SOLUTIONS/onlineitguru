const { query } = require('../db/mysql');

async function createResetRecord({ id, email, otp, expiresAt }) {
  await query(
    `INSERT INTO password_resets (id, email, otp, token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [id, email, otp, otp, expiresAt]
  );
  return id;
}

async function findLatestByEmailAndOtp(email, otp) {
  const rows = await query(
    `SELECT email, created_at
     FROM password_resets
     WHERE email = ?
       AND (otp = ? OR token = ?)
       AND (expires_at IS NULL OR expires_at > NOW())
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, otp, otp]
  );
  return rows[0] || null;
}

async function deleteByEmail(email) {
  await query(
    `DELETE FROM password_resets WHERE email = ?`,
    [email]
  );
}

module.exports = {
  createResetRecord,
  findLatestByEmailAndOtp,
  deleteByEmail
};
