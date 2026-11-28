const categoryService = require('../services/category.service');
const asyncHandler = require('../utils/async-handler');

const listCategories = asyncHandler(async (req, res) => {
  const data = await categoryService.listCategories(req.query);
  res.status(200).json({ success: true, data });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const data = await categoryService.getCategoryById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.createCategory(req.body);
  res.status(201).json({ success: true, data });
});

const updateCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.updateCategory(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.deleteCategory(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
