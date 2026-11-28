const sectionService = require('../services/section.service');
const asyncHandler = require('../utils/async-handler');

const listSections = asyncHandler(async (req, res) => {
  const data = await sectionService.listSections(req.query);
  res.status(200).json({ success: true, data });
});

const getSectionById = asyncHandler(async (req, res) => {
  const data = await sectionService.getSectionById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createSection = asyncHandler(async (req, res) => {
  const data = await sectionService.createSection(req.body);
  res.status(201).json({ success: true, data });
});

const updateSection = asyncHandler(async (req, res) => {
  const data = await sectionService.updateSection(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteSection = asyncHandler(async (req, res) => {
  const data = await sectionService.deleteSection(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection
};
