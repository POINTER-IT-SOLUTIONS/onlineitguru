const express = require('express');

const adminEnquiryController = require('../controllers/admin-enquiry.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  enquiryIdParamSchema,
  enquiryListQuerySchema
} = require('../validators/admin-enquiry.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', validateRequest(enquiryListQuerySchema, 'query'), adminEnquiryController.listEnquiries);
router.get('/:id', validateRequest(enquiryIdParamSchema, 'params'), adminEnquiryController.getEnquiryById);

module.exports = router;
