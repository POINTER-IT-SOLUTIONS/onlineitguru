const publicService = require('../services/public.service');
const publicChatService = require('../services/public-chat.service');
const asyncHandler = require('../utils/async-handler');
const { generatePresignedUrl } = require('../utils/s3');
const AppError = require('../utils/app-error');

const getHomePage = asyncHandler(async (req, res) => {
  const data = await publicService.getHomePage();
  res.status(200).json({ success: true, data });
});

const listCategories = asyncHandler(async (req, res) => {
  const data = await publicService.listCategories();
  res.status(200).json({ success: true, data });
});

const getCategoryBySlug = asyncHandler(async (req, res) => {
  const data = await publicService.getCategoryBySlug(req.params.slug);
  if (!data) {
    throw new AppError(404, 'Category not found');
  }
  res.status(200).json({ success: true, data });
});

const listCourses = asyncHandler(async (req, res) => {
  const data = await publicService.listCourses(req.query);
  res.status(200).json({ success: true, data });
});

const listMasterCourses = asyncHandler(async (req, res) => {
  const data = await publicService.listMasterCourses(req.query);
  res.status(200).json({ success: true, data });
});

const listBlogs = asyncHandler(async (req, res) => {
  const data = await publicService.listBlogs(req.query);
  res.status(200).json({ success: true, data });
});

const listTutorials = asyncHandler(async (req, res) => {
  const data = await publicService.listTutorials(req.query);
  res.status(200).json({ success: true, data });
});

const listInterviewQuestions = asyncHandler(async (req, res) => {
  const data = await publicService.listInterviewQuestions(req.query);
  res.status(200).json({ success: true, data });
});

const listReviews = asyncHandler(async (req, res) => {
  const data = await publicService.listReviews(req.query);
  res.status(200).json({ success: true, data });
});

const listCourseSectionsByCourseId = asyncHandler(async (req, res) => {
  const data = await publicService.listCourseSectionsByCourseId(req.query.courseId);
  res.status(200).json({ success: true, data });
});

const getCourseBySlug = asyncHandler(async (req, res) => {
  const data = await publicService.getCourseBySlug(req.params.slug);
  res.status(200).json({ success: true, data });
});

const getCourseReviews = asyncHandler(async (req, res) => {
  const data = await publicService.getCourseReviews(req.params.slug);
  res.status(200).json({ success: true, data });
});

const getPageBySlug = asyncHandler(async (req, res) => {
  const data = await publicService.getPageBySlug(req.params.slug);
  res.status(200).json({ success: true, data });
});

const listPages = asyncHandler(async (req, res) => {
  const data = await publicService.listPages();
  res.status(200).json({ success: true, data });
});

const getSeoData = asyncHandler(async (req, res) => {
  const data = await publicService.getSeoData(req.query);
  res.status(200).json({ success: true, data });
});

const createLead = asyncHandler(async (req, res) => {
  const data = await publicService.createLead(req.body);
  res.status(201).json({ success: true, data });
});

const createEnquiry = asyncHandler(async (req, res) => {
  const data = await publicService.createEnquiry(req.body);
  res.status(201).json({ success: true, data });
});

const chatWithAdvisor = asyncHandler(async (req, res) => {
  const clientKey = req.body.sessionId || req.ip || 'anonymous';
  const data = await publicChatService.chatWithAdvisor(req.body, clientKey);
  res.status(200).json({ success: true, data });
});

const openChatSession = asyncHandler(async (req, res) => {
  const data = await publicChatService.openChatSession(req.body);
  res.status(200).json({ success: true, data });
});

const getVisitorChatMessages = asyncHandler(async (req, res) => {
  const data = await publicChatService.getVisitorChatMessages(req.params.sessionId, req.query.after);
  res.status(200).json({ success: true, data });
});

const listChatAdvisors = asyncHandler(async (_req, res) => {
  const data = await publicChatService.listAdvisorAvatars();
  res.status(200).json({
    success: true,
    data: data.advisors,
    aiEnabled: data.aiEnabled
  });
});

const createCourseReview = asyncHandler(async (req, res) => {
  const data = await publicService.createReview(req.user.id, req.user.name, req.body);
  res.status(201).json({ success: true, data });
});

const getPresignedUploadUrl = asyncHandler(async (req, res) => {
  const { fileName, fileType, folder } = req.query;

  if (!fileName || !fileType) {
    throw new AppError(400, 'Please provide both fileName and fileType in query parameters.');
  }

  const data = await generatePresignedUrl(fileName, fileType, folder || 'courses');

  res.status(200).json({
    success: true,
    data
  });
});

const extractLinkedinPhotoHandler = asyncHandler(async (req, res) => {
  const url = req.body?.url || req.query?.url;
  if (!url) {
    return res.status(400).json({ success: false, message: 'LinkedIn URL is required' });
  }
  const { extractLinkedinPhoto } = require('../utils/linkedin-scraper');
  const photoUrl = await extractLinkedinPhoto(url);
  res.status(200).json({
    success: true,
    photoUrl,
    data: {
      photoUrl
    }
  });
});

module.exports = {
  getHomePage,
  listCategories,
  getCategoryBySlug,
  listCourses,
  listMasterCourses,
  listBlogs,
  listTutorials,
  listInterviewQuestions,
  listReviews,
  listCourseSectionsByCourseId,
  getCourseBySlug,
  getCourseReviews,
  listPages,
  getPageBySlug,
  getSeoData,
  createLead,
  createEnquiry,
  chatWithAdvisor,
  openChatSession,
  getVisitorChatMessages,
  listChatAdvisors,
  createCourseReview,
  getPresignedUploadUrl,
  extractLinkedinPhotoHandler
};
