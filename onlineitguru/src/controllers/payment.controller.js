const { env } = require('../config/env');
const paymentService = require('../services/payment.service');
const asyncHandler = require('../utils/async-handler');

const initiateIciciPayment = asyncHandler(async (req, res) => {
  const data = await paymentService.initiateIciciPayment(req.body);
  res.status(201).json({ success: true, data });
});

const handleIciciCallback = asyncHandler(async (req, res) => {
  const data = await paymentService.handleIciciCallback({ ...req.query, ...req.body });
  const redirectUrl = data.success ? env.ICICI_PG_SUCCESS_URL : env.ICICI_PG_FAILURE_URL;

  if (redirectUrl) {
    const url = new URL(redirectUrl);
    url.searchParams.set('paymentId', data.payment.id);
    url.searchParams.set('merchantTxnNo', data.payment.merchantTxnNo);
    url.searchParams.set('status', data.payment.status);
    res.redirect(302, url.toString());
    return;
  }

  res.status(200).json({ success: true, data });
});

const checkIciciPaymentStatus = asyncHandler(async (req, res) => {
  const data = await paymentService.checkIciciPaymentStatus(req.params.merchantTxnNo);
  res.status(200).json({ success: true, data });
});

const getPaymentById = asyncHandler(async (req, res) => {
  const data = await paymentService.getPaymentById(req.params.id);
  res.status(200).json({ success: true, data });
});

const completePaidUserProfile = asyncHandler(async (req, res) => {
  const data = await paymentService.completePaidUserProfile(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const paymentResult = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: req.params.status,
      paymentId: req.query.paymentId || null,
      merchantTxnNo: req.query.merchantTxnNo || null
    }
  });
});

module.exports = {
  initiateIciciPayment,
  handleIciciCallback,
  checkIciciPaymentStatus,
  getPaymentById,
  completePaidUserProfile,
  paymentResult
};
