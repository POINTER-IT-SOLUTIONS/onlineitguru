const adminPaymentRepository = require('../repositories/admin-payment.repository');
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

function mapPendingPayment(item) {
  return {
    id: item.id,
    courseId: item.course_id,
    courseTitle: item.course_title,
    courseSlug: item.course_slug,
    userId: item.user_id,
    userName: item.user_name,
    email: item.email,
    phone: item.phone,
    status: item.status,
    transactionId: item.transaction_id,
    paymentData: item.payment_data,
    paymentResponse: item.payment_response,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listPendingPayments(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminPaymentRepository.list({
      search: query.search,
      limit,
      offset
    }),
    adminPaymentRepository.count({
      search: query.search
    })
  ]);

  return {
    items: items.map(mapPendingPayment),
    pagination: getPagination(page, limit, total)
  };
}

async function getPendingPaymentById(id) {
  const item = await adminPaymentRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Pending payment not found');
  }

  return mapPendingPayment(item);
}

async function createPendingPayment(payload) {
  const item = await adminPaymentRepository.create(payload);
  return mapPendingPayment(item);
}

async function updatePendingPayment(id, payload) {
  const item = await adminPaymentRepository.update(id, payload);

  if (!item) {
    throw new AppError(404, 'Pending payment not found');
  }

  return mapPendingPayment(item);
}

async function deletePendingPayment(id) {
  const deleted = await adminPaymentRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Pending payment not found');
  }

  return { deleted: true };
}

module.exports = {
  listPendingPayments,
  getPendingPaymentById,
  createPendingPayment,
  updatePendingPayment,
  deletePendingPayment
};
