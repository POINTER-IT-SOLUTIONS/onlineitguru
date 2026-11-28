const express = require('express');

const adminReviewController = require('../controllers/admin-review.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  reviewIdParamSchema,
  reviewListQuerySchema,
  createReviewSchema,
  updateReviewSchema
} = require('../validators/admin-review.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(reviewListQuerySchema, 'query'), adminReviewController.listReviews);
router.get('/:id', validateRequest(reviewIdParamSchema, 'params'), adminReviewController.getReviewById);
router.post('/', validateRequest(createReviewSchema), adminReviewController.createReview);
router.patch(
  '/:id',
  validateRequest(reviewIdParamSchema, 'params'),
  validateRequest(updateReviewSchema),
  adminReviewController.updateReview
);
router.delete('/:id', validateRequest(reviewIdParamSchema, 'params'), adminReviewController.deleteReview);

module.exports = router;
