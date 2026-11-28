const express = require('express');

const courseController = require('../controllers/course.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', courseController.listCourses);
router.get('/:id', courseController.getCourseById);
router.post('/', courseController.createCourse);
router.patch('/:id', courseController.updateCourse);
router.delete('/:id', courseController.deleteCourse);

module.exports = router;
