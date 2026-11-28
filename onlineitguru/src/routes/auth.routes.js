const express = require('express');

const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');
const validateRequest = require('../middlewares/validate-request');
const {
  linkedinCallbackQuerySchema,
  linkedinLoginSchema,
  linkedinProfileLoginSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
  googleCallbackQuerySchema,
  googleLoginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema
} = require('../validators/auth.validator');

const router = express.Router();

router.post('/login', validateRequest(loginSchema), authController.login);
router.post('/register', validateRequest(registerSchema), authController.register);
router.post('/user/login', validateRequest(loginSchema), authController.userLogin);
router.post('/forgot-password', validateRequest(forgotPasswordSchema), authController.forgotPassword);
router.post('/verify-reset-otp', validateRequest(verifyResetOtpSchema), authController.verifyResetOtp);
router.post('/reset-password', validateRequest(resetPasswordSchema), authController.resetPassword);
router.get('/linkedin/url', authController.linkedinUrl);
router.get(
  '/linkedin/callback',
  validateRequest(linkedinCallbackQuerySchema, 'query'),
  authController.linkedinCallback
);
router.post('/linkedin/login', validateRequest(linkedinLoginSchema), authController.linkedinLogin);
router.post('/linkedin/profile', validateRequest(linkedinProfileLoginSchema), authController.linkedinProfileLogin);

router.get('/google/url', authController.googleUrl);
router.get(
  '/google/callback',
  validateRequest(googleCallbackQuerySchema, 'query'),
  authController.googleCallback
);
router.post('/google/login', validateRequest(googleLoginSchema), authController.googleLogin);

router.post('/admin/login', validateRequest(loginSchema), authController.adminLogin);
router.post('/check-email', authController.checkEmail);
router.get('/me', authenticate, authController.me);
router.post('/me', authenticate, validateRequest(updateProfileSchema), authController.updateProfile);
router.get('/me/enrollments', authenticate, authController.myEnrollments);

module.exports = router;
