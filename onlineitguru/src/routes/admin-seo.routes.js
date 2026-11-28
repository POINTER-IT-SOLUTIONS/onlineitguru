const express = require('express');

const adminSeoController = require('../controllers/admin-seo.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  listQuerySchema,
  idParamSchema,
  seoPageCreateSchema,
  seoPageUpdateSchema,
  seoSettingCreateSchema,
  seoSettingUpdateSchema,
  seoMetaTagCreateSchema,
  seoMetaTagUpdateSchema
} = require('../validators/admin-seo.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin', 'content_creator'));

router.get('/pages', validateRequest(listQuerySchema, 'query'), adminSeoController.listSeoPages);
router.get('/pages/:id', validateRequest(idParamSchema, 'params'), adminSeoController.getSeoPageById);
router.post('/pages', validateRequest(seoPageCreateSchema), adminSeoController.createSeoPage);
router.patch(
  '/pages/:id',
  validateRequest(idParamSchema, 'params'),
  validateRequest(seoPageUpdateSchema),
  adminSeoController.updateSeoPage
);
router.delete('/pages/:id', validateRequest(idParamSchema, 'params'), adminSeoController.deleteSeoPage);

router.get('/settings', validateRequest(listQuerySchema, 'query'), adminSeoController.listSeoSettings);
router.get('/settings/:id', validateRequest(idParamSchema, 'params'), adminSeoController.getSeoSettingById);
router.post('/settings', validateRequest(seoSettingCreateSchema), adminSeoController.createSeoSetting);
router.patch(
  '/settings/:id',
  validateRequest(idParamSchema, 'params'),
  validateRequest(seoSettingUpdateSchema),
  adminSeoController.updateSeoSetting
);
router.delete('/settings/:id', validateRequest(idParamSchema, 'params'), adminSeoController.deleteSeoSetting);

router.get('/meta-tags', validateRequest(listQuerySchema, 'query'), adminSeoController.listSeoMetaTags);
router.get('/meta-tags/:id', validateRequest(idParamSchema, 'params'), adminSeoController.getSeoMetaTagById);
router.post('/meta-tags', validateRequest(seoMetaTagCreateSchema), adminSeoController.createSeoMetaTag);
router.patch(
  '/meta-tags/:id',
  validateRequest(idParamSchema, 'params'),
  validateRequest(seoMetaTagUpdateSchema),
  adminSeoController.updateSeoMetaTag
);
router.delete('/meta-tags/:id', validateRequest(idParamSchema, 'params'), adminSeoController.deleteSeoMetaTag);

module.exports = router;
