const adminPaymentHistoryService = require('../services/admin-payment-history.service');
const asyncHandler = require('../utils/async-handler');

const listPayments = asyncHandler(async (req, res) => {
  const data = await adminPaymentHistoryService.listPayments(req.query);
  res.status(200).json({ success: true, data });
});

const getPaymentById = asyncHandler(async (req, res) => {
  const data = await adminPaymentHistoryService.getPaymentById(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listPayments,
  getPaymentById
};
