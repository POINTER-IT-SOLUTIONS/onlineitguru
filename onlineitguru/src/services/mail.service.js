const nodemailer = require('nodemailer');

const { env } = require('../config/env');
const AppError = require('../utils/app-error');

function assertMailConfig() {
  const missing = [];

  if (!env.SMTP_HOST) missing.push('SMTP_HOST');
  if (!env.SMTP_PORT) missing.push('SMTP_PORT');
  if (!env.SMTP_USER) missing.push('SMTP_USER');
  if (!env.SMTP_PASSWORD) missing.push('SMTP_PASSWORD');
  if (!env.SMTP_FROM_EMAIL) missing.push('SMTP_FROM_EMAIL');

  if (missing.length) {
    throw new AppError(500, `SMTP is not configured. Missing: ${missing.join(', ')}`);
  }
}

function createTransporter() {
  assertMailConfig();

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD
    }
  });
}

async function sendMail({ to, subject, text, html, replyTo }) {
  const transporter = createTransporter();

  return transporter.sendMail({
    from: env.SMTP_FROM_EMAIL,
    to,
    subject,
    text,
    html,
    replyTo
  });
}

module.exports = {
  sendMail
};
