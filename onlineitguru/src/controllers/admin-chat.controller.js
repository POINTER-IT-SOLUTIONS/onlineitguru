const adminChatService = require('../services/admin-chat.service');
const asyncHandler = require('../utils/async-handler');

const listSessions = asyncHandler(async (req, res) => {
  const data = await adminChatService.listSessions(req.query);
  res.status(200).json({ success: true, data });
});

const getSummary = asyncHandler(async (req, res) => {
  const data = await adminChatService.getSummary(req.query?.day);
  res.status(200).json({ success: true, data });
});

const getSessionMessages = asyncHandler(async (req, res) => {
  const data = await adminChatService.getSessionMessages(req.params.id, req.query.after);
  res.status(200).json({ success: true, data });
});

const takeoverSession = asyncHandler(async (req, res) => {
  const data = await adminChatService.takeoverSession(req.params.id, req.user);
  res.status(200).json({ success: true, data });
});

const sendAdminReply = asyncHandler(async (req, res) => {
  const data = await adminChatService.sendAdminReply(req.params.id, req.body.content, req.user);
  res.status(201).json({ success: true, data });
});

const releaseSession = asyncHandler(async (req, res) => {
  const data = await adminChatService.releaseSession(req.params.id, req.user);
  res.status(200).json({ success: true, data });
});

const closeSession = asyncHandler(async (req, res) => {
  const data = await adminChatService.closeSession(req.params.id, req.user);
  res.status(200).json({ success: true, data });
});

const requestVisitorDetails = asyncHandler(async (req, res) => {
  const data = await adminChatService.requestVisitorDetails(req.params.id, req.user);
  res.status(200).json({ success: true, data });
});

const lookupCourses = asyncHandler(async (req, res) => {
  const data = await adminChatService.lookupCourses({
    q: req.query.q,
    slug: req.query.slug
  });
  res.status(200).json({ success: true, data });
});

const getPresence = asyncHandler(async (req, res) => {
  const data = await adminChatService.getPresence(req.user);
  res.status(200).json({ success: true, data });
});

const setPresence = asyncHandler(async (req, res) => {
  const data = await adminChatService.setPresence(req.user, req.body?.available);
  res.status(200).json({ success: true, data });
});

const heartbeatPresence = asyncHandler(async (req, res) => {
  const data = await adminChatService.heartbeatPresence(req.user);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listSessions,
  getSummary,
  getSessionMessages,
  takeoverSession,
  sendAdminReply,
  releaseSession,
  closeSession,
  requestVisitorDetails,
  lookupCourses,
  getPresence,
  setPresence,
  heartbeatPresence
};
