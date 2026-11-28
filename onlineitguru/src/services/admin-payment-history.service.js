const adminPaymentHistoryRepository = require('../repositories/admin-payment-history.repository');
const AppError = require('../utils/app-error');

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function getListInput(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

function safeParseJson(jsonString) {
  if (!jsonString) return null;
  if (typeof jsonString === 'object') return jsonString;
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    return jsonString;
  }
}

function formatCurrency(amount, currencyCode) {
  const symbol = (currencyCode === '356' || currencyCode === 'INR') ? '₹' : (currencyCode === '840' || currencyCode === 'USD') ? '$' : '';
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function mapPaymentHistoryItem(item, includeLogs = false) {
  const mapped = {
    id: item.id,
    userId: item.user_id,
    customerName: item.customer_name,
    customerEmail: item.customer_email,
    customerPhone: item.customer_phone,
    userName: item.user_name || item.customer_name,
    userEmail: item.user_email || item.customer_email,
    userPhone: item.user_phone || item.customer_phone,
    courseId: item.course_id,
    courseTitle: item.course_title,
    courseSlug: item.course_slug,
    merchantTxnNo: item.merchant_txn_no,
    gatewayTxnId: item.gateway_txn_id,
    gatewayPaymentId: item.gateway_payment_id,
    paymentMode: item.payment_mode,
    paymentInstrument: item.payment_instrument,
    gateway: item.gateway,
    amount: item.amount,
    currencyCode: item.currency_code,
    formattedAmount: formatCurrency(item.amount, item.currency_code),
    status: item.status,
    secureHashVerified: Boolean(item.secure_hash_verified),
    failureReason: item.failure_reason,
    paidAt: item.paid_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };

  if (includeLogs) {
    mapped.paymentRequest = safeParseJson(item.payment_request);
    mapped.initiateResponse = safeParseJson(item.initiate_response);
    mapped.callbackResponse = safeParseJson(item.callback_response);
    mapped.statusResponse = safeParseJson(item.status_response);
  }

  return mapped;
}

async function listPayments(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminPaymentHistoryRepository.list({
      search: query.search,
      status: query.status,
      gateway: query.gateway,
      limit,
      offset
    }),
    adminPaymentHistoryRepository.count({
      search: query.search,
      status: query.status,
      gateway: query.gateway
    })
  ]);

  return {
    items: items.map((item) => mapPaymentHistoryItem(item, false)),
    pagination: getPagination(page, limit, total)
  };
}

async function getPaymentById(id) {
  const item = await adminPaymentHistoryRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Payment record not found');
  }

  return mapPaymentHistoryItem(item, true);
}

module.exports = {
  listPayments,
  getPaymentById
};
