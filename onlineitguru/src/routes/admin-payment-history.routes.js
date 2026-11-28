const express = require('express');

const adminPaymentHistoryController = require('../controllers/admin-payment-history.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  paymentHistoryIdParamSchema,
  paymentHistoryListQuerySchema
} = require('../validators/admin-payment-history.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(paymentHistoryListQuerySchema, 'query'), adminPaymentHistoryController.listPayments);
router.get('/:id', validateRequest(paymentHistoryIdParamSchema, 'params'), adminPaymentHistoryController.getPaymentById);

module.exports = router;
