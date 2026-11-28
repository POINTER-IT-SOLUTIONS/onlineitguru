const express = require('express');

const courseTemplateController = require('../controllers/course-template.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', courseTemplateController.listTemplates);
router.get('/:id', courseTemplateController.getTemplateById);
router.patch('/:id', courseTemplateController.updateTemplate);

module.exports = router;
