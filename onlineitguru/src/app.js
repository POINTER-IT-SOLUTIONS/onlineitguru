const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const pinoHttp = require('pino-http');

const { env } = require('./config/env');
const { logger } = require('./config/logger');
const authRoutes = require('./routes/auth.routes');
const adminCategoryRoutes = require('./routes/category.routes');
const adminContentRoutes = require('./routes/admin-content.routes');
const adminCourseRoutes = require('./routes/course.routes');
const adminChatRoutes = require('./routes/admin-chat.routes');
const adminEnquiryRoutes = require('./routes/admin-enquiry.routes');
const adminCourseOfferRoutes = require('./routes/course-offer.routes');
const adminCourseTemplateRoutes = require('./routes/course-template.routes');
const adminPaymentRoutes = require('./routes/admin-payment.routes');
const adminPaymentHistoryRoutes = require('./routes/admin-payment-history.routes');
const adminReviewRoutes = require('./routes/admin-review.routes');
const adminSectionRoutes = require('./routes/section.routes');
const adminSeoRoutes = require('./routes/admin-seo.routes');
const adminUpcomingBatchRoutes = require('./routes/upcoming-batch.routes');
const healthRoutes = require('./routes/health.routes');
const adminUserRoutes = require('./routes/user.routes');
const adminLinkedinReviewRoutes = require('./routes/linkedin-review.routes');
const adminTrainerRoutes = require('./routes/admin-trainer.routes');
const paymentRoutes = require('./routes/payment.routes');
const publicRoutes = require('./routes/public.routes');
const notFoundHandler = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(
  pinoHttp({
    logger,
    customProps: () => ({
      service: env.APP_NAME
    })
  })
);

app.get('/', (req, res) => {
  res.json({
    success: true,
    service: env.APP_NAME,
    environment: env.NODE_ENV,
    message: 'API is running'
  });
});

app.use('/', healthRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/admin/categories', adminCategoryRoutes);
app.use('/api/v1/admin/content', adminContentRoutes);
app.use('/api/v1/admin/courses', adminCourseRoutes);
app.use('/api/v1/admin/chats', adminChatRoutes);
app.use('/api/v1/admin/enquiries', adminEnquiryRoutes);
app.use('/api/v1/admin/course-offers', adminCourseOfferRoutes);
app.use('/api/v1/admin/course-templates', adminCourseTemplateRoutes);
app.use('/api/v1/admin/pending-payments', adminPaymentRoutes);
app.use('/api/v1/admin/payments', adminPaymentHistoryRoutes);
app.use('/api/v1/admin/reviews', adminReviewRoutes);
app.use('/api/v1/admin/sections', adminSectionRoutes);
app.use('/api/v1/admin/seo', adminSeoRoutes);
app.use('/api/v1/admin/upcoming-batches', adminUpcomingBatchRoutes);
app.use('/api/v1/admin/users', adminUserRoutes);
app.use('/api/v1/admin/linkedin-reviews', adminLinkedinReviewRoutes);
app.use('/api/v1/admin/trainers', adminTrainerRoutes);

const publicController = require('./controllers/public.controller');
app.all('/api/extract-linkedin-photo', publicController.extractLinkedinPhotoHandler);
app.all('/api/v1/extract-linkedin-photo', publicController.extractLinkedinPhotoHandler);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
