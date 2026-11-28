const adminContentService = require('../services/admin-content.service');
const asyncHandler = require('../utils/async-handler');

const listContent = asyncHandler(async (req, res) => {
  const data = await adminContentService.listContent(req.params.type, req.query);
  res.status(200).json({ success: true, data });
});

const getContentById = asyncHandler(async (req, res) => {
  const data = await adminContentService.getContentById(req.params.type, req.params.id);
  res.status(200).json({ success: true, data });
});

const createContent = asyncHandler(async (req, res) => {
  const data = await adminContentService.createContent(req.params.type, req.body);
  res.status(201).json({ success: true, data });
});

const updateContent = asyncHandler(async (req, res) => {
  const data = await adminContentService.updateContent(req.params.type, req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteContent = asyncHandler(async (req, res) => {
  const data = await adminContentService.deleteContent(req.params.type, req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listContent,
  getContentById,
  createContent,
  updateContent,
  deleteContent
};
