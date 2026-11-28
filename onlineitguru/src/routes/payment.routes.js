const express = require('express');

const paymentController = require('../controllers/payment.controller');
const validateRequest = require('../middlewares/validate-request');
const {
  completePaidUserProfileSchema,
  initiateIciciPaymentSchema,
  merchantTxnNoParamSchema,
  paymentIdParamSchema
} = require('../validators/payment.validator');

const router = express.Router();

router.post('/icici/initiate', validateRequest(initiateIciciPaymentSchema), paymentController.initiateIciciPayment);
router.post('/icici/callback', paymentController.handleIciciCallback);
router.get('/icici/callback', paymentController.handleIciciCallback);
router.post(
  '/icici/status/:merchantTxnNo',
  validateRequest(merchantTxnNoParamSchema, 'params'),
  paymentController.checkIciciPaymentStatus
);
router.get('/result/:status', paymentController.paymentResult);
router.post(
  '/:id/complete-profile',
  validateRequest(paymentIdParamSchema, 'params'),
  validateRequest(completePaidUserProfileSchema),
  paymentController.completePaidUserProfile
);
router.get('/:id', validateRequest(paymentIdParamSchema, 'params'), paymentController.getPaymentById);

module.exports = router;
