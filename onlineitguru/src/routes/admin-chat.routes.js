const express = require('express');

const adminChatController = require('../controllers/admin-chat.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const validateRequest = require('../middlewares/validate-request');
const {
  chatIdParamSchema,
  adminChatListQuerySchema,
  adminChatSummaryQuerySchema,
  adminChatMessagesQuerySchema,
  adminChatReplySchema
} = require('../validators/admin-chat.validator');

const router = express.Router();

router.use(authenticate);
router.use(authorize('admin'));

router.get(
  '/summary',
  validateRequest(adminChatSummaryQuerySchema, 'query'),
  adminChatController.getSummary
);
router.get('/course-lookup', adminChatController.lookupCourses);
router.get('/presence', adminChatController.getPresence);
router.post('/presence', adminChatController.setPresence);
router.post('/presence/heartbeat', adminChatController.heartbeatPresence);
router.get('/', validateRequest(adminChatListQuerySchema, 'query'), adminChatController.listSessions);
router.get(
  '/:id/messages',
  validateRequest(chatIdParamSchema, 'params'),
  validateRequest(adminChatMessagesQuerySchema, 'query'),
  adminChatController.getSessionMessages
);
router.post(
  '/:id/takeover',
  validateRequest(chatIdParamSchema, 'params'),
  adminChatController.takeoverSession
);
router.post(
  '/:id/messages',
  validateRequest(chatIdParamSchema, 'params'),
  validateRequest(adminChatReplySchema),
  adminChatController.sendAdminReply
);
router.post(
  '/:id/release',
  validateRequest(chatIdParamSchema, 'params'),
  adminChatController.releaseSession
);
router.post(
  '/:id/close',
  validateRequest(chatIdParamSchema, 'params'),
  adminChatController.closeSession
);
router.post(
  '/:id/request-details',
  validateRequest(chatIdParamSchema, 'params'),
  adminChatController.requestVisitorDetails
);

module.exports = router;
