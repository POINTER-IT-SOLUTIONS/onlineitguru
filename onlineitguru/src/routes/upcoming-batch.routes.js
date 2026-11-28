const express = require('express');

const upcomingBatchController = require('../controllers/upcoming-batch.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  batchIdParamSchema,
  batchListQuerySchema,
  createBatchSchema,
  updateBatchSchema
} = require('../validators/upcoming-batch.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(batchListQuerySchema, 'query'), upcomingBatchController.listBatches);
router.get('/:id', validateRequest(batchIdParamSchema, 'params'), upcomingBatchController.getBatchById);
router.post('/', validateRequest(createBatchSchema), upcomingBatchController.createBatch);
router.patch(
  '/:id',
  validateRequest(batchIdParamSchema, 'params'),
  validateRequest(updateBatchSchema),
  upcomingBatchController.updateBatch
);
router.delete('/:id', validateRequest(batchIdParamSchema, 'params'), upcomingBatchController.deleteBatch);

module.exports = router;
