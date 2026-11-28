const adminSeoService = require('../services/admin-seo.service');
const asyncHandler = require('../utils/async-handler');

const listSeoPages = asyncHandler(async (req, res) => {
  const data = await adminSeoService.listSeoPages(req.query);
  res.status(200).json({ success: true, data });
});

const getSeoPageById = asyncHandler(async (req, res) => {
  const data = await adminSeoService.getSeoPageById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createSeoPage = asyncHandler(async (req, res) => {
  const data = await adminSeoService.createSeoPage(req.body);
  res.status(201).json({ success: true, data });
});

const updateSeoPage = asyncHandler(async (req, res) => {
  const data = await adminSeoService.updateSeoPage(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteSeoPage = asyncHandler(async (req, res) => {
  const data = await adminSeoService.deleteSeoPage(req.params.id);
  res.status(200).json({ success: true, data });
});

const listSeoSettings = asyncHandler(async (req, res) => {
  const data = await adminSeoService.listSeoSettings(req.query);
  res.status(200).json({ success: true, data });
});

const getSeoSettingById = asyncHandler(async (req, res) => {
  const data = await adminSeoService.getSeoSettingById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createSeoSetting = asyncHandler(async (req, res) => {
  const data = await adminSeoService.createSeoSetting(req.body);
  res.status(201).json({ success: true, data });
});

const updateSeoSetting = asyncHandler(async (req, res) => {
  const data = await adminSeoService.updateSeoSetting(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteSeoSetting = asyncHandler(async (req, res) => {
  const data = await adminSeoService.deleteSeoSetting(req.params.id);
  res.status(200).json({ success: true, data });
});

const listSeoMetaTags = asyncHandler(async (req, res) => {
  const data = await adminSeoService.listSeoMetaTags(req.query);
  res.status(200).json({ success: true, data });
});

const getSeoMetaTagById = asyncHandler(async (req, res) => {
  const data = await adminSeoService.getSeoMetaTagById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createSeoMetaTag = asyncHandler(async (req, res) => {
  const data = await adminSeoService.createSeoMetaTag(req.body);
  res.status(201).json({ success: true, data });
});

const updateSeoMetaTag = asyncHandler(async (req, res) => {
  const data = await adminSeoService.updateSeoMetaTag(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteSeoMetaTag = asyncHandler(async (req, res) => {
  const data = await adminSeoService.deleteSeoMetaTag(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listSeoPages,
  getSeoPageById,
  createSeoPage,
  updateSeoPage,
  deleteSeoPage,
  listSeoSettings,
  getSeoSettingById,
  createSeoSetting,
  updateSeoSetting,
  deleteSeoSetting,
  listSeoMetaTags,
  getSeoMetaTagById,
  createSeoMetaTag,
  updateSeoMetaTag,
  deleteSeoMetaTag
};
