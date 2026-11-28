const express = require('express');

const adminPaymentController = require('../controllers/admin-payment.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  pendingPaymentIdParamSchema,
  pendingPaymentListQuerySchema,
  createPendingPaymentSchema,
  updatePendingPaymentSchema
} = require('../validators/admin-payment.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(pendingPaymentListQuerySchema, 'query'), adminPaymentController.listPendingPayments);
router.get('/:id', validateRequest(pendingPaymentIdParamSchema, 'params'), adminPaymentController.getPendingPaymentById);
router.post('/', validateRequest(createPendingPaymentSchema), adminPaymentController.createPendingPayment);
router.patch(
  '/:id',
  validateRequest(pendingPaymentIdParamSchema, 'params'),
  validateRequest(updatePendingPaymentSchema),
  adminPaymentController.updatePendingPayment
);
router.delete(
  '/:id',
  validateRequest(pendingPaymentIdParamSchema, 'params'),
  adminPaymentController.deletePendingPayment
);

module.exports = router;
