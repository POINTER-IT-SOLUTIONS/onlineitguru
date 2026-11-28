const courseTemplateService = require('../services/course-template.service');
const asyncHandler = require('../utils/async-handler');

const listTemplates = asyncHandler(async (req, res) => {
  const data = await courseTemplateService.listTemplates();
  res.status(200).json({ success: true, data });
});

const getTemplateById = asyncHandler(async (req, res) => {
  const data = await courseTemplateService.getTemplateById(req.params.id);
  res.status(200).json({ success: true, data });
});

const updateTemplate = asyncHandler(async (req, res) => {
  const data = await courseTemplateService.updateTemplate(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listTemplates,
  getTemplateById,
  updateTemplate
};
