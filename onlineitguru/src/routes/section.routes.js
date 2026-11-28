const express = require('express');

const sectionController = require('../controllers/section.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', sectionController.listSections);
router.get('/:id', sectionController.getSectionById);
router.post('/', sectionController.createSection);
router.patch('/:id', sectionController.updateSection);
router.delete('/:id', sectionController.deleteSection);

module.exports = router;
