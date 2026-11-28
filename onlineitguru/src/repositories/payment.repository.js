const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function findById(id) {
  const rows = await query(
    `SELECT p.*, COALESCE(u.name, p.customer_name) AS user_name,
            COALESCE(u.email, p.customer_email) AS user_email,
            COALESCE(u.phone, p.customer_phone) AS user_phone,
            c.title AS course_title, c.slug AS course_slug
     FROM payments p
     LEFT JOIN users u
       ON u.id = p.user_id
      AND u.deleted_at IS NULL
     INNER JOIN courses c
       ON c.id = p.course_id
      AND c.deleted_at IS NULL
     WHERE p.id = ?
       AND p.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function findByMerchantTxnNo(merchantTxnNo) {
  const rows = await query(
    `SELECT *
     FROM payments
     WHERE merchant_txn_no = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [merchantTxnNo]
  );

  return rows[0] || null;
}

async function create(payload) {
  await query(
    `INSERT INTO payments (
       id, user_id, course_id, customer_name, customer_email, customer_phone,
       merchant_txn_no, gateway, amount, currency_code,
       status, payment_request, initiate_response, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      payload.id,
      payload.userId || null,
      payload.courseId,
      payload.customerName,
      payload.customerEmail,
      payload.customerPhone || null,
      payload.merchantTxnNo,
      payload.gateway,
      payload.amount,
      payload.currencyCode,
      payload.status,
      payload.paymentRequest,
      payload.initiateResponse
    ]
  );

  return findById(payload.id);
}

async function assignUser(id, userId) {
  await query(
    `UPDATE payments
     SET user_id = ?,
         updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [userId, id]
  );

  return findById(id);
}

async function updateInitiateResponse(id, payload) {
  await query(
    `UPDATE payments
     SET status = ?,
         initiate_response = ?,
         failure_reason = ?,
         updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [payload.status, payload.initiateResponse, payload.failureReason || null, id]
  );

  return findById(id);
}

async function updateCallback(id, payload) {
  await query(
    `UPDATE payments
     SET status = ?,
         gateway_txn_id = ?,
         gateway_payment_id = ?,
         payment_mode = ?,
         payment_instrument = ?,
         callback_response = ?,
         secure_hash_verified = ?,
         failure_reason = ?,
         paid_at = ?,
         updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [
      payload.status,
      payload.gatewayTxnId || null,
      payload.gatewayPaymentId || null,
      payload.paymentMode || null,
      payload.paymentInstrument || null,
      payload.callbackResponse,
      payload.secureHashVerified ? 1 : 0,
      payload.failureReason || null,
      payload.paidAt || null,
      id
    ]
  );

  return findById(id);
}

async function updateStatusResponse(id, payload) {
  await query(
    `UPDATE payments
     SET status = ?,
         status_response = ?,
         gateway_txn_id = COALESCE(?, gateway_txn_id),
         gateway_payment_id = COALESCE(?, gateway_payment_id),
         payment_mode = COALESCE(?, payment_mode),
         failure_reason = ?,
         paid_at = COALESCE(?, paid_at),
         updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [
      payload.status,
      payload.statusResponse,
      payload.gatewayTxnId || null,
      payload.gatewayPaymentId || null,
      payload.paymentMode || null,
      payload.failureReason || null,
      payload.paidAt || null,
      id
    ]
  );

  return findById(id);
}

async function findActiveEnrollment({ userId, courseId }) {
  const rows = await query(
    `SELECT *
     FROM course_enrollments
     WHERE user_id = ?
       AND course_id = ?
       AND status = 'active'
       AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId, courseId]
  );

  return rows[0] || null;
}

async function createEnrollment({ userId, courseId, paymentId }) {
  const existing = await findActiveEnrollment({ userId, courseId });

  if (existing) {
    return existing;
  }

  const id = randomUUID();
  await query(
    `INSERT INTO course_enrollments (
       id, user_id, course_id, payment_id, status, enrolled_at, created_at, updated_at
     ) VALUES (?, ?, ?, ?, 'active', NOW(), NOW(), NOW())`,
    [id, userId, courseId, paymentId]
  );

  return findActiveEnrollment({ userId, courseId });
}

async function findEnrollmentsByUserId(userId) {
  return query(
    `SELECT ce.id, ce.user_id, ce.course_id, ce.payment_id, ce.status, ce.enrolled_at,
            ce.created_at, ce.updated_at,
            c.title AS course_title, c.slug AS course_slug, c.subtitle AS course_subtitle,
            c.description AS course_description, c.preview_image AS course_preview_image,
            c.duration AS course_duration, c.training_format AS course_training_format,
            p.amount AS payment_amount, p.currency_code AS payment_currency_code,
            p.merchant_txn_no AS payment_merchant_txn_no, p.gateway_txn_id AS payment_gateway_txn_id
     FROM course_enrollments ce
     INNER JOIN courses c
       ON c.id = ce.course_id
      AND c.deleted_at IS NULL
     LEFT JOIN payments p
       ON p.id = ce.payment_id
      AND p.deleted_at IS NULL
     WHERE ce.user_id = ?
       AND ce.deleted_at IS NULL
     ORDER BY ce.enrolled_at DESC, ce.created_at DESC`,
    [userId]
  );
}

module.exports = {
  findById,
  findByMerchantTxnNo,
  create,
  assignUser,
  updateInitiateResponse,
  updateCallback,
  updateStatusResponse,
  createEnrollment,
  findEnrollmentsByUserId
};
