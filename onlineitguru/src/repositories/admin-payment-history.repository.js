const { query } = require('../db/mysql');

async function findById(id) {
  const rows = await query(
    `SELECT p.id, p.user_id, p.course_id, p.customer_name, p.customer_email, p.customer_phone,
            p.merchant_txn_no, p.gateway, p.amount, p.currency_code,
            p.status, p.gateway_txn_id, p.gateway_payment_id, p.payment_mode, p.payment_instrument,
            p.secure_hash_verified, p.failure_reason, p.payment_request, p.initiate_response,
            p.callback_response, p.status_response, p.paid_at, p.created_at, p.updated_at,
            COALESCE(u.name, p.customer_name) AS user_name,
            COALESCE(u.email, p.customer_email) AS user_email,
            COALESCE(u.phone, p.customer_phone) AS user_phone,
            c.title AS course_title, c.slug AS course_slug
     FROM payments p
     LEFT JOIN users u
       ON u.id = p.user_id
      AND u.deleted_at IS NULL
     LEFT JOIN courses c
       ON c.id = p.course_id
      AND c.deleted_at IS NULL
     WHERE p.id = ?
       AND p.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function list({ search, status, gateway, limit, offset }) {
  const filters = ['p.deleted_at IS NULL'];
  const params = [];

  if (status) {
    const s = status.toLowerCase();
    if (s === 'paid' || s === 'success') {
      filters.push("p.status IN ('paid', 'success', 'SUCCESS')");
    } else if (s === 'failed') {
      filters.push("p.status IN ('failed', 'FAILED')");
    } else if (s === 'pending' || s === 'redirect_pending') {
      filters.push("p.status IN ('pending', 'redirect_pending', 'initiated')");
    } else {
      filters.push('p.status = ?');
      params.push(status);
    }
  }

  if (gateway) {
    filters.push('p.gateway = ?');
    params.push(gateway);
  }

  if (search) {
    filters.push(
      '(p.customer_name LIKE ? OR p.customer_email LIKE ? OR p.customer_phone LIKE ? OR p.merchant_txn_no LIKE ? OR p.gateway_txn_id LIKE ? OR c.title LIKE ?)'
    );
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT p.id, p.user_id, p.course_id, p.customer_name, p.customer_email, p.customer_phone,
            p.merchant_txn_no, p.gateway, p.amount, p.currency_code,
            p.status, p.gateway_txn_id, p.gateway_payment_id, p.payment_mode, p.payment_instrument,
            p.secure_hash_verified, p.failure_reason, p.paid_at, p.created_at, p.updated_at,
            COALESCE(u.name, p.customer_name) AS user_name,
            COALESCE(u.email, p.customer_email) AS user_email,
            COALESCE(u.phone, p.customer_phone) AS user_phone,
            c.title AS course_title, c.slug AS course_slug
     FROM payments p
     LEFT JOIN users u
       ON u.id = p.user_id
      AND u.deleted_at IS NULL
     LEFT JOIN courses c
       ON c.id = p.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY p.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search, status, gateway }) {
  const filters = ['p.deleted_at IS NULL'];
  const params = [];

  if (status) {
    const s = status.toLowerCase();
    if (s === 'paid' || s === 'success') {
      filters.push("p.status IN ('paid', 'success', 'SUCCESS')");
    } else if (s === 'failed') {
      filters.push("p.status IN ('failed', 'FAILED')");
    } else if (s === 'pending' || s === 'redirect_pending') {
      filters.push("p.status IN ('pending', 'redirect_pending', 'initiated')");
    } else {
      filters.push('p.status = ?');
      params.push(status);
    }
  }

  if (gateway) {
    filters.push('p.gateway = ?');
    params.push(gateway);
  }

  if (search) {
    filters.push(
      '(p.customer_name LIKE ? OR p.customer_email LIKE ? OR p.customer_phone LIKE ? OR p.merchant_txn_no LIKE ? OR p.gateway_txn_id LIKE ? OR c.title LIKE ?)'
    );
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM payments p
     LEFT JOIN courses c
       ON c.id = p.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

module.exports = {
  findById,
  list,
  count
};
