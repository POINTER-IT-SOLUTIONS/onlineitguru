const express = require('express');

const publicController = require('../controllers/public.controller');
const courseOfferController = require('../controllers/course-offer.controller');
const linkedinReviewController = require('../controllers/linkedin-review.controller');
const upcomingBatchController = require('../controllers/upcoming-batch.controller');
const trainerController = require('../controllers/trainer.controller');
const validateRequest = require('../middlewares/validate-request');
const authenticate = require('../middlewares/authenticate');
const {
  chatMessagesQuerySchema,
  chatOpenSchema,
  chatSchema,
  chatVisitorSessionParamSchema,
  contentListQuerySchema,
  courseListQuerySchema,
  courseSectionsQuerySchema,
  courseSlugParamSchema,
  enquirySchema,
  leadSchema,
  pageSlugParamSchema,
  seoQuerySchema
} = require('../validators/public.validator');
const {
  linkedinReviewIdParamSchema,
  publicLinkedinReviewListQuerySchema
} = require('../validators/linkedin-review.validator');
const { offerIdParamSchema, offerListQuerySchema } = require('../validators/course-offer.validator');
const { publicBatchListQuerySchema } = require('../validators/upcoming-batch.validator');

const router = express.Router();

router.get('/home', publicController.getHomePage);
router.get('/seo', validateRequest(seoQuerySchema, 'query'), publicController.getSeoData);
router.get('/categories', publicController.listCategories);
router.get('/categories/:slug', publicController.getCategoryBySlug);
router.get('/courses', validateRequest(courseListQuerySchema, 'query'), publicController.listCourses);
router.get(
  '/master-courses',
  validateRequest(courseListQuerySchema, 'query'),
  publicController.listMasterCourses
);
router.get('/blogs', validateRequest(contentListQuerySchema, 'query'), publicController.listBlogs);
router.get('/tutorials', validateRequest(contentListQuerySchema, 'query'), publicController.listTutorials);
router.get(
  '/interview-questions',
  validateRequest(contentListQuerySchema, 'query'),
  publicController.listInterviewQuestions
);
router.get('/reviews', validateRequest(courseListQuerySchema, 'query'), publicController.listReviews);
router.get(
  '/course-offers',
  validateRequest(offerListQuerySchema, 'query'),
  courseOfferController.listPublicOffers
);
router.get(
  '/course-offers/:id',
  validateRequest(offerIdParamSchema, 'params'),
  courseOfferController.getPublicOfferById
);
router.get(
  '/upcoming-batches',
  validateRequest(publicBatchListQuerySchema, 'query'),
  upcomingBatchController.listPublicBatches
);
router.get('/trainers', trainerController.listPublicTrainers);
router.get(
  '/linkedin-reviews',
  validateRequest(publicLinkedinReviewListQuerySchema, 'query'),
  linkedinReviewController.listPublicReviews
);
router.get(
  '/linkedin-reviews/:id',
  validateRequest(linkedinReviewIdParamSchema, 'params'),
  linkedinReviewController.getPublicReviewById
);
router.get(
  '/course-sections',
  validateRequest(courseSectionsQuerySchema, 'query'),
  publicController.listCourseSectionsByCourseId
);
router.get(
  '/courses/:slug',
  validateRequest(courseSlugParamSchema, 'params'),
  publicController.getCourseBySlug
);
router.get(
  '/courses/:slug/reviews',
  validateRequest(courseSlugParamSchema, 'params'),
  publicController.getCourseReviews
);
router.get('/pages', publicController.listPages);
router.get('/pages/:slug', validateRequest(pageSlugParamSchema, 'params'), publicController.getPageBySlug);
router.post('/leads', validateRequest(leadSchema), publicController.createLead);
router.post('/enquiries', validateRequest(enquirySchema), publicController.createEnquiry);
router.post('/chat', validateRequest(chatSchema), publicController.chatWithAdvisor);
router.post('/chat/open', validateRequest(chatOpenSchema), publicController.openChatSession);
router.get('/chat/advisors', publicController.listChatAdvisors);
router.get(
  '/chat/:sessionId/messages',
  validateRequest(chatVisitorSessionParamSchema, 'params'),
  validateRequest(chatMessagesQuerySchema, 'query'),
  publicController.getVisitorChatMessages
);
router.post('/reviews', authenticate, publicController.createCourseReview);
router.get('/upload-url', authenticate, publicController.getPresignedUploadUrl);
router.all('/extract-linkedin-photo', publicController.extractLinkedinPhotoHandler);

module.exports = router;
