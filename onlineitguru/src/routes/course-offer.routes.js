const express = require('express');

const courseOfferController = require('../controllers/course-offer.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  createOfferSchema,
  offerIdParamSchema,
  offerListQuerySchema,
  updateOfferSchema
} = require('../validators/course-offer.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(offerListQuerySchema, 'query'), courseOfferController.listOffers);
router.get('/:id', validateRequest(offerIdParamSchema, 'params'), courseOfferController.getOfferById);
router.post('/', validateRequest(createOfferSchema), courseOfferController.createOffer);
router.patch(
  '/:id',
  validateRequest(offerIdParamSchema, 'params'),
  validateRequest(updateOfferSchema),
  courseOfferController.updateOffer
);
router.delete('/:id', validateRequest(offerIdParamSchema, 'params'), courseOfferController.deleteOffer);

module.exports = router;
