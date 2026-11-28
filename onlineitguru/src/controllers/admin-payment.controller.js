const adminPaymentService = require('../services/admin-payment.service');
const asyncHandler = require('../utils/async-handler');

const listPendingPayments = asyncHandler(async (req, res) => {
  const data = await adminPaymentService.listPendingPayments(req.query);
  res.status(200).json({ success: true, data });
});

const getPendingPaymentById = asyncHandler(async (req, res) => {
  const data = await adminPaymentService.getPendingPaymentById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createPendingPayment = asyncHandler(async (req, res) => {
  const data = await adminPaymentService.createPendingPayment(req.body);
  res.status(201).json({ success: true, data });
});

const updatePendingPayment = asyncHandler(async (req, res) => {
  const data = await adminPaymentService.updatePendingPayment(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deletePendingPayment = asyncHandler(async (req, res) => {
  const data = await adminPaymentService.deletePendingPayment(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listPendingPayments,
  getPendingPaymentById,
  createPendingPayment,
  updatePendingPayment,
  deletePendingPayment
};
