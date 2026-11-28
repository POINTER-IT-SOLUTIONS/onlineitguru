const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function findById(id) {
  const rows = await query(
    `SELECT pp.id, pp.course_id, pp.user_id, pp.email, pp.phone, pp.status,
            pp.transaction_id, pp.payment_data, pp.payment_response,
            pp.created_at, pp.updated_at,
            u.name AS user_name,
            c.title AS course_title, c.slug AS course_slug
     FROM pending_payments pp
     LEFT JOIN users u
       ON u.email = pp.email
      AND u.deleted_at IS NULL
     LEFT JOIN courses c
       ON c.id = pp.course_id
      AND c.deleted_at IS NULL
     WHERE pp.id = ?
       AND pp.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function list({ search, limit, offset }) {
  const filters = ['pp.deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(c.title LIKE ? OR pp.email LIKE ? OR pp.phone LIKE ? OR pp.status LIKE ? OR pp.transaction_id LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT pp.id, pp.course_id, pp.user_id, pp.email, pp.phone, pp.status,
            pp.transaction_id, pp.payment_data, pp.payment_response,
            pp.created_at, pp.updated_at,
            u.name AS user_name,
            c.title AS course_title, c.slug AS course_slug
     FROM pending_payments pp
     LEFT JOIN users u
       ON u.email = pp.email
      AND u.deleted_at IS NULL
     LEFT JOIN courses c
       ON c.id = pp.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY pp.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search }) {
  const filters = ['pp.deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(c.title LIKE ? OR pp.email LIKE ? OR pp.phone LIKE ? OR pp.status LIKE ? OR pp.transaction_id LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM pending_payments pp
     LEFT JOIN courses c
       ON c.id = pp.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO pending_payments (
       id, course_id, user_id, email, phone, status, transaction_id, payment_data, payment_response, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.courseId,
      payload.userId || null,
      payload.email || null,
      payload.phone || null,
      payload.status || null,
      payload.transactionId || null,
      payload.paymentData || null,
      payload.paymentResponse || null
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];

  if (payload.courseId !== undefined) {
    fields.push('course_id = ?');
    values.push(payload.courseId);
  }

  if (payload.userId !== undefined) {
    fields.push('user_id = ?');
    values.push(payload.userId || null);
  }

  if (payload.email !== undefined) {
    fields.push('email = ?');
    values.push(payload.email || null);
  }

  if (payload.phone !== undefined) {
    fields.push('phone = ?');
    values.push(payload.phone || null);
  }

  if (payload.status !== undefined) {
    fields.push('status = ?');
    values.push(payload.status || null);
  }

  if (payload.transactionId !== undefined) {
    fields.push('transaction_id = ?');
    values.push(payload.transactionId || null);
  }

  if (payload.paymentData !== undefined) {
    fields.push('payment_data = ?');
    values.push(payload.paymentData || null);
  }

  if (payload.paymentResponse !== undefined) {
    fields.push('payment_response = ?');
    values.push(payload.paymentResponse || null);
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE pending_payments
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE pending_payments
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  findById,
  list,
  count,
  create,
  update,
  remove
};
