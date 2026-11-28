const express = require('express');

const linkedinReviewController = require('../controllers/linkedin-review.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  adminLinkedinReviewListQuerySchema,
  createLinkedinReviewSchema,
  linkedinReviewIdParamSchema,
  updateLinkedinReviewSchema
} = require('../validators/linkedin-review.validator');

const router = express.Router();

router.get('/oauth/callback', linkedinReviewController.oauthCallback);

router.use(authenticate);
router.use(authorize('admin'));

router.get('/oauth/url', linkedinReviewController.getOauthUrl);
router.post('/sync', linkedinReviewController.syncOrganizationPosts);
router.get('/', validateRequest(adminLinkedinReviewListQuerySchema, 'query'), linkedinReviewController.listAdminReviews);
router.get('/:id', validateRequest(linkedinReviewIdParamSchema, 'params'), linkedinReviewController.getAdminReviewById);
router.post('/', validateRequest(createLinkedinReviewSchema), linkedinReviewController.createReview);
router.patch(
  '/:id',
  validateRequest(linkedinReviewIdParamSchema, 'params'),
  validateRequest(updateLinkedinReviewSchema),
  linkedinReviewController.updateReview
);
router.delete(
  '/:id',
  validateRequest(linkedinReviewIdParamSchema, 'params'),
  linkedinReviewController.deleteReview
);

module.exports = router;
