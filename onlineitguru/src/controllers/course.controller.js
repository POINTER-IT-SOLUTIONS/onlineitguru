const courseService = require('../services/course.service');
const asyncHandler = require('../utils/async-handler');

const listCourses = asyncHandler(async (req, res) => {
  const data = await courseService.listCourses(req.query);
  res.status(200).json({ success: true, data });
});

const getCourseById = asyncHandler(async (req, res) => {
  const data = await courseService.getCourseById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createCourse = asyncHandler(async (req, res) => {
  const data = await courseService.createCourse(req.body);
  res.status(201).json({ success: true, data });
});

const updateCourse = asyncHandler(async (req, res) => {
  const data = await courseService.updateCourse(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const data = await courseService.deleteCourse(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};
