const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { env } = require('../config/env');
const paymentRepository = require('../repositories/payment.repository');
const userRepository = require('../repositories/user.repository');
const passwordResetRepository = require('../repositories/password-reset.repository');
const mailService = require('./mail.service');
const AppError = require('../utils/app-error');

function signToken(user) {
  return jwt.sign(
    {
      roles: user.roles
    },
    env.JWT_SECRET,
    {
      subject: String(user.id),
      expiresIn: env.JWT_EXPIRES_IN
    }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    socialId: user.socialId,
    socialType: user.socialType,
    linkedinUrl: user.linkedinUrl,
    roles: user.roles,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function getLinkedinAuthUrl() {
  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_AUTH_REDIRECT_URI) {
    throw new AppError(400, 'LinkedIn login is not configured');
  }

  const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', env.LINKEDIN_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.LINKEDIN_AUTH_REDIRECT_URI);
  url.searchParams.set('state', `user-login-${Date.now()}`);
  url.searchParams.set('scope', env.LINKEDIN_AUTH_SCOPES);

  return url.toString();
}

async function exchangeLinkedinAuthCode(code) {
  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_CLIENT_SECRET || !env.LINKEDIN_AUTH_REDIRECT_URI) {
    throw new AppError(400, 'LinkedIn login is not configured');
  }

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: env.LINKEDIN_CLIENT_ID,
      client_secret: env.LINKEDIN_CLIENT_SECRET,
      redirect_uri: env.LINKEDIN_AUTH_REDIRECT_URI
    })
  });
  const payload = await response.json();

  if (!response.ok || !payload.access_token) {
    throw new AppError(502, 'Unable to exchange LinkedIn login code', payload);
  }

  return payload.access_token;
}

async function fetchLinkedinUser(accessToken) {
  const response = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  const payload = await response.json();

  if (!response.ok || !payload.sub) {
    throw new AppError(502, 'Unable to fetch LinkedIn user details', payload);
  }

  if (!payload.email) {
    throw new AppError(400, 'LinkedIn account did not return an email address');
  }

  // Try fetching vanityName to build the profile URL
  try {
    const meResponse = await fetch('https://api.linkedin.com/v2/me?projection=(id,vanityName)', {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
    if (meResponse.ok) {
      const mePayload = await meResponse.json();
      if (mePayload.vanityName) {
        payload.profileUrl = `https://www.linkedin.com/in/${mePayload.vanityName}`;
      }
    }
  } catch (err) {
    console.error('Failed to retrieve LinkedIn vanity name:', err);
  }

  return payload;
}

async function ensureUserRole(userId) {
  const role = await userRepository.findRoleByName('user');

  if (!role) {
    throw new AppError(400, 'User role does not exist');
  }

  await userRepository.assignRole({
    userId,
    roleId: role.id,
    actorId: userId
  });
}

async function loginWithLinkedinProfile(linkedinUser) {
  const email = linkedinUser.email.toLowerCase();
  const socialId = linkedinUser.sub || linkedinUser.id || linkedinUser.socialId;

  let user = await userRepository.findBySocial('linkedin', socialId);

  if (!user) {
    user = await userRepository.findByEmail(email);
  }

  if (user) {
    await userRepository.update(user.id, {
      avatar: linkedinUser.picture || user.avatar,
      socialId,
      socialType: 'linkedin',
      emailVerifiedAt: linkedinUser.emailVerified || linkedinUser.email_verified ? new Date() : user.emailVerifiedAt,
      linkedinUrl: linkedinUser.profileUrl || user.linkedinUrl || null
    });
  } else {
    const bcrypt = require('bcryptjs');
    const { randomUUID } = require('crypto');
    const userId = randomUUID();
    const generatedPassword = await bcrypt.hash(randomUUID() + randomUUID(), 12);

    await userRepository.create({
      id: userId,
      name: linkedinUser.name || `${linkedinUser.given_name || ''} ${linkedinUser.family_name || ''}`.trim() || email,
      firstName: linkedinUser.given_name || linkedinUser.firstName || null,
      lastName: linkedinUser.family_name || linkedinUser.lastName || null,
      email,
      phone: null,
      status: 'active',
      password: generatedPassword.replace(/^\$2a\$/, '$2y$'),
      avatar: linkedinUser.picture || null,
      socialId,
      socialType: 'linkedin',
      emailVerifiedAt: linkedinUser.emailVerified || linkedinUser.email_verified ? new Date() : null,
      linkedinUrl: linkedinUser.profileUrl || null,
      createdBy: userId
    });
    await ensureUserRole(userId);
    user = await userRepository.findById(userId);
  }

  let refreshedUser = await userRepository.findById(user.id);

  if (!refreshedUser.roles.includes('user')) {
    await ensureUserRole(refreshedUser.id);
    refreshedUser = await userRepository.findById(refreshedUser.id);
  }

  return {
    token: signToken(refreshedUser),
    user: sanitizeUser(refreshedUser),
    provider: 'linkedin'
  };
}

async function loginWithLinkedinCode(code) {
  const accessToken = await exchangeLinkedinAuthCode(code);
  const linkedinUser = await fetchLinkedinUser(accessToken);
  return loginWithLinkedinProfile(linkedinUser);
}

async function login(payload, allowedRoles = []) {
  const user = await userRepository.findForAuthByEmail(payload.email);

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const normalizedHash = user.password.replace(/^\$2y\$/, '$2a$');
  const passwordMatches = await bcrypt.compare(payload.password, normalizedHash);

  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  if (allowedRoles.length && !user.roles.some((role) => allowedRoles.includes(role))) {
    throw new AppError(403, 'You do not have permission to access this application');
  }

  return {
    token: signToken(user),
    user: sanitizeUser(user)
  };
}

async function loginUser(payload) {
  return login(payload, ['user']);
}

async function loginAdmin(payload) {
  return login(payload, ['admin', 'content_creator']);
}

async function getProfile(userId) {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return sanitizeUser(user);
}

function mapEnrollment(enrollment) {
  return {
    id: enrollment.id,
    userId: enrollment.user_id,
    courseId: enrollment.course_id,
    paymentId: enrollment.payment_id,
    status: enrollment.status,
    enrolledAt: enrollment.enrolled_at,
    course: {
      id: enrollment.course_id,
      title: enrollment.course_title,
      slug: enrollment.course_slug,
      subtitle: enrollment.course_subtitle,
      description: enrollment.course_description,
      previewImage: enrollment.course_preview_image,
      duration: enrollment.course_duration,
      trainingFormat: enrollment.course_training_format
    },
    payment: {
      amount: enrollment.payment_amount,
      currencyCode: enrollment.payment_currency_code,
      merchantTxnNo: enrollment.payment_merchant_txn_no,
      gatewayTxnId: enrollment.payment_gateway_txn_id
    },
    createdAt: enrollment.created_at,
    updatedAt: enrollment.updated_at
  };
}

async function getMyEnrollments(userId) {
  const rows = await paymentRepository.findEnrollmentsByUserId(userId);
  return rows.map(mapEnrollment);
}

async function register(payload) {
  const { name, email, password } = payload;
  const normalizedEmail = email.toLowerCase();

  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError(400, 'User with this email already exists');
  }

  const { randomUUID } = require('crypto');
  const userId = randomUUID();
  const hashedPassword = await bcrypt.hash(password, 12);

  await userRepository.create({
    id: userId,
    name,
    email: normalizedEmail,
    status: 'active',
    password: hashedPassword.replace(/^\$2a\$/, '$2y$'),
    createdBy: userId
  });

  await ensureUserRole(userId);

  const refreshedUser = await userRepository.findById(userId);

  return {
    token: signToken(refreshedUser),
    user: sanitizeUser(refreshedUser)
  };
}

async function updateProfile(userId, payload) {
  const userService = require('./user.service');

  const allowedData = {};
  if (payload.name !== undefined) allowedData.name = payload.name;
  if (payload.phone !== undefined) allowedData.phone = payload.phone;
  if (payload.avatar !== undefined) allowedData.avatar = payload.avatar;
  
  if (payload.linkedinUrl !== undefined) {
    allowedData.linkedinUrl = payload.linkedinUrl === '' ? null : payload.linkedinUrl;
    if (allowedData.linkedinUrl && !allowedData.avatar) {
      try {
        const { extractLinkedinPhoto } = require('../utils/linkedin-scraper');
        const photo = await extractLinkedinPhoto(allowedData.linkedinUrl);
        if (photo) {
          allowedData.avatar = photo;
        }
      } catch (err) {
        console.error('[updateProfile] Error extracting LinkedIn photo:', err.message);
      }
    }
  }

  const updatedUser = await userService.updateUser(userId, allowedData, userId);
  return sanitizeUser(updatedUser);
}

async function checkEmailExists(email) {
  const user = await userRepository.findByEmail(email.toLowerCase());
  return !!user;
}

function getGoogleAuthUrl() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_REDIRECT_URI) {
    throw new AppError(400, 'Google login is not configured');
  }

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.GOOGLE_REDIRECT_URI);
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('access_type', 'online');
  url.searchParams.set('state', `google-login-${Date.now()}`);

  return url.toString();
}

async function exchangeGoogleAuthCode(code) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REDIRECT_URI) {
    throw new AppError(400, 'Google login is not configured');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI
    })
  });
  const payload = await response.json();

  if (!response.ok || !payload.access_token) {
    throw new AppError(502, 'Unable to exchange Google login code', payload);
  }

  return payload.access_token;
}

async function fetchGoogleUser(accessToken) {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  const payload = await response.json();

  if (!response.ok || !payload.sub) {
    throw new AppError(502, 'Unable to fetch Google user details', payload);
  }

  return payload;
}

async function loginWithGoogleProfile(googleUser) {
  const email = googleUser.email.toLowerCase();
  const socialId = googleUser.sub;

  let user = await userRepository.findBySocial('google', socialId);

  if (!user) {
    user = await userRepository.findByEmail(email);
  }

  if (user) {
    await userRepository.update(user.id, {
      avatar: googleUser.picture || user.avatar,
      socialId,
      socialType: 'google',
      emailVerifiedAt: googleUser.email_verified ? new Date() : user.emailVerifiedAt
    });
  } else {
    const bcrypt = require('bcryptjs');
    const { randomUUID } = require('crypto');
    const userId = randomUUID();
    const generatedPassword = await bcrypt.hash(randomUUID() + randomUUID(), 12);

    await userRepository.create({
      id: userId,
      name: googleUser.name || email,
      firstName: googleUser.given_name || null,
      lastName: googleUser.family_name || null,
      email,
      phone: null,
      status: 'active',
      password: generatedPassword.replace(/^\$2a\$/, '$2y$'),
      avatar: googleUser.picture || null,
      socialId,
      socialType: 'google',
      emailVerifiedAt: googleUser.email_verified ? new Date() : null,
      createdBy: userId
    });
    await ensureUserRole(userId);
    user = await userRepository.findById(userId);
  }

  let refreshedUser = await userRepository.findById(user.id);

  if (!refreshedUser.roles.includes('user')) {
    await ensureUserRole(refreshedUser.id);
    refreshedUser = await userRepository.findById(refreshedUser.id);
  }

  return {
    token: signToken(refreshedUser),
    user: sanitizeUser(refreshedUser),
    provider: 'google'
  };
}

async function loginWithGoogleCode(code) {
  const accessToken = await exchangeGoogleAuthCode(code);
  const googleUser = await fetchGoogleUser(accessToken);
  return loginWithGoogleProfile(googleUser);
}

async function forgotPassword({ email }) {
  const normalizedEmail = email.toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);

  if (!user) {
    return {
      message: 'If an account exists with this email, a 6-digit password reset code has been sent.'
    };
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const { randomUUID } = require('crypto');
  const resetId = randomUUID();

  // OTP expires in 15 minutes
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await passwordResetRepository.deleteByEmail(normalizedEmail);

  await passwordResetRepository.createResetRecord({
    id: resetId,
    email: normalizedEmail,
    otp,
    expiresAt
  });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #4f46e5; text-align: center;">OnlineITGuru Password Reset</h2>
      <p>Hello <strong>${user.name || 'User'}</strong>,</p>
      <p>You requested to reset your password. Use the following 6-digit OTP code to reset your password:</p>
      <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1f2937; border-radius: 6px; margin: 20px 0;">
        ${otp}
      </div>
      <p style="color: #6b7280; font-size: 14px;">This code will expire in 15 minutes. If you did not request a password reset, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
      <p style="color: #9ca3af; font-size: 12px; text-align: center;">&copy; OnlineITGuru. All rights reserved.</p>
    </div>
  `;

  try {
    await mailService.sendMail({
      to: normalizedEmail,
      subject: 'OnlineITGuru - Password Reset OTP Code',
      text: `Your password reset code is: ${otp}`,
      html
    });
  } catch (err) {
    console.error('[forgotPassword] Failed to send email:', err.message);
    if (!env.SMTP_HOST || env.NODE_ENV === 'development') {
      console.log(`\n========================================\n[DEV PASSWORD RESET OTP] for ${normalizedEmail}: ${otp}\n========================================\n`);
    } else {
      throw new AppError(500, `Failed to send password reset email: ${err.message}`);
    }
  }

  return {
    message: 'If an account exists with this email, a 6-digit password reset code has been sent.'
  };
}

async function verifyResetOtp({ email, otp }) {
  const normalizedEmail = email.toLowerCase();
  const resetRecord = await passwordResetRepository.findLatestByEmailAndOtp(normalizedEmail, otp);

  if (!resetRecord) {
    throw new AppError(400, 'Invalid or expired OTP code');
  }

  return {
    valid: true,
    message: 'OTP verified successfully'
  };
}

async function resetPassword({ email, otp, newPassword }) {
  const normalizedEmail = email.toLowerCase();
  const resetRecord = await passwordResetRepository.findLatestByEmailAndOtp(normalizedEmail, otp);

  if (!resetRecord) {
    throw new AppError(400, 'Invalid or expired OTP code');
  }

  const user = await userRepository.findByEmail(normalizedEmail);
  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  const formattedPassword = hashedPassword.replace(/^\$2a\$/, '$2y$');

  await userRepository.update(user.id, {
    password: formattedPassword
  });

  await passwordResetRepository.deleteByEmail(normalizedEmail);

  return {
    message: 'Password reset successfully. You can now login with your new password.'
  };
}

module.exports = {
  getLinkedinAuthUrl,
  loginWithLinkedinProfile,
  loginWithLinkedinCode,
  login,
  loginUser,
  loginAdmin,
  getProfile,
  getMyEnrollments,
  register,
  updateProfile,
  checkEmailExists,
  getGoogleAuthUrl,
  loginWithGoogleCode,
  forgotPassword,
  verifyResetOtp,
  resetPassword
};

