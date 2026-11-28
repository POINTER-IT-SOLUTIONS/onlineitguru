const { env } = require('../config/env');
const authService = require('../services/auth.service');
const asyncHandler = require('../utils/async-handler');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const linkedinUrl = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      authorizationUrl: authService.getLinkedinAuthUrl()
    }
  });
});

const linkedinLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithLinkedinCode(req.body.code);

  res.status(200).json({
    success: true,
    data: result
  });
});

const linkedinProfileLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithLinkedinProfile(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const linkedinCallback = asyncHandler(async (req, res) => {
  if (req.query.error) {
    const errorUrl = new URL(`${env.FRONTEND_URL}/auth/linkedin/callback`);
    errorUrl.searchParams.set('error', req.query.error_description || req.query.error);
    res.redirect(302, errorUrl.toString());
    return;
  }

  const result = await authService.loginWithLinkedinCode(req.query.code);

  const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/linkedin/callback`);
  redirectUrl.searchParams.set('token', result.token);
  res.redirect(302, redirectUrl.toString());
});

const userLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: user
  });
});

const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await authService.getMyEnrollments(req.user.id);

  res.status(200).json({
    success: true,
    count: enrollments.length,
    data: enrollments
  });
});


const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);

  const tracking = req.body.trackingData || {};
  const clickId = req.body.clickid || tracking.clickid || tracking.click_id;

  if (clickId) {
    const secret = env.APPNERVE_SECRET || '27f3e1b0-8598-4b6e-a576-b21298433819';
    const postbackId = env.APPNERVE_POSTBACK_ID || '82394440';
    const params = new URLSearchParams({
      secret,
      event: 'signup',
      value: tracking.value || tracking.courseAmount || '0',
      clickid: clickId,
      impressionid: tracking.impressionid || '',
      appname: tracking.appname || '',
      appid: tracking.appid || '',
      bundle: tracking.bundle || '',
      domain: tracking.domain || 'onlineitguru.com',
      source_id: tracking.source_id || '',
      channel_id: tracking.channel_id || '',
      subid1: tracking.courseTitle || tracking.subid1 || '',
      subid2: tracking.courseId || tracking.subid2 || '',
      subid3: req.body.email || tracking.email || '',
      subid4: tracking.pageUrl || tracking.subid4 || '',
      subid5: 'success',
      subid6: tracking.subid6 || '',
      subid7: tracking.subid7 || '',
      idfa: tracking.idfa || tracking.ifa || '',
      sale_amount: tracking.sale_amount || tracking.courseAmount || '0'
    });

    const postbackUrl = `https://exchange.appnerve.net/postback/${postbackId}?${params.toString()}`;

    fetch(postbackUrl)
      .then((r) => console.log('[Appnerve S2S] Postback status:', r.status))
      .catch((err) => console.error('[Appnerve S2S] Postback error:', err.message));
  }

  res.status(201).json({
    success: true,
    data: result
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const result = await authService.updateProfile(req.user.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: result
  });
});

const checkEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ success: false, message: 'Email is required' });
    return;
  }
  const exists = await authService.checkEmailExists(email);
  res.status(200).json({
    success: true,
    data: { exists }
  });
});

const googleUrl = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      authorizationUrl: authService.getGoogleAuthUrl()
    }
  });
});

const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogleCode(req.body.code);

  res.status(200).json({
    success: true,
    data: result
  });
});

const googleCallback = asyncHandler(async (req, res) => {
  if (req.query.error) {
    const errorUrl = new URL(`${env.FRONTEND_URL}/auth/google/callback`);
    errorUrl.searchParams.set('error', req.query.error);
    res.redirect(302, errorUrl.toString());
    return;
  }

  const result = await authService.loginWithGoogleCode(req.query.code);

  const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/google/callback`);
  redirectUrl.searchParams.set('token', result.token);
  res.redirect(302, redirectUrl.toString());
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const verifyResetOtp = asyncHandler(async (req, res) => {
  const result = await authService.verifyResetOtp(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);

  res.status(200).json({
    success: true,
    data: result
  });
});

module.exports = {
  login,
  register,
  linkedinUrl,
  linkedinLogin,
  linkedinProfileLogin,
  linkedinCallback,
  userLogin,
  adminLogin,
  me,
  myEnrollments,
  updateProfile,
  checkEmail,
  googleUrl,
  googleLogin,
  googleCallback,
  forgotPassword,
  verifyResetOtp,
  resetPassword
};

