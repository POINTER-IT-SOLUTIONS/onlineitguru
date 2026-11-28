const express = require('express');

const adminContentController = require('../controllers/admin-content.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  adminContentTypeParamSchema,
  adminContentIdParamSchema,
  adminContentListQuerySchema,
  adminContentCreateSchema,
  adminContentUpdateSchema
} = require('../validators/admin-content.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin', 'content_creator'));

router.get(
  '/:type',
  validateRequest(adminContentTypeParamSchema, 'params'),
  validateRequest(adminContentListQuerySchema, 'query'),
  adminContentController.listContent
);
router.get(
  '/:type/:id',
  validateRequest(adminContentIdParamSchema, 'params'),
  adminContentController.getContentById
);
router.post(
  '/:type',
  validateRequest(adminContentTypeParamSchema, 'params'),
  validateRequest(adminContentCreateSchema),
  adminContentController.createContent
);
router.patch(
  '/:type/:id',
  validateRequest(adminContentIdParamSchema, 'params'),
  validateRequest(adminContentUpdateSchema),
  adminContentController.updateContent
);
router.delete(
  '/:type/:id',
  validateRequest(adminContentIdParamSchema, 'params'),
  adminContentController.deleteContent
);

module.exports = router;
