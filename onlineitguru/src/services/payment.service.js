const { randomBytes, randomUUID } = require('crypto');

const { env } = require('../config/env');
const courseRepository = require('../repositories/course.repository');
const paymentRepository = require('../repositories/payment.repository');
const userService = require('./user.service');
const mailService = require('./mail.service');
const AppError = require('../utils/app-error');
const { formatPgDate, generateSecureHash, verifySecureHash } = require('../utils/icici-pg');
const { normalizePhoneNumber: formatPhoneWithCountryCode } = require('../utils/phone-formatter');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPaidAt(paidAt) {
  if (!paidAt) {
    return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  }

  if (paidAt instanceof Date) {
    return paidAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  }

  const str = String(paidAt).trim();
  if (/^\d{14}$/.test(str)) {
    const iso = `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}T${str.slice(8, 10)}:${str.slice(10, 12)}:${str.slice(12, 14)}+05:30`;
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  }

  const dateObj = new Date(str);
  if (!Number.isNaN(dateObj.getTime())) {
    return dateObj.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  }

  return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
}

async function sendStudentPaymentEmail(payment) {
  if (!payment) return;
  const userEmail = payment.customer_email || payment.user_email || payment.userEmail || payment.customerEmail;
  if (!userEmail || userEmail === 'N/A' || !userEmail.includes('@')) {
    console.log('[Student Email] No valid student email address available for confirmation.');
    return;
  }

  try {
    const courseTitle = payment.course_title || payment.courseTitle || 'Online IT Guru Course';
    const userName = payment.user_name || payment.userName || payment.customer_name || payment.customerName || 'Student';
    const rawPhone = payment.customer_phone || payment.user_phone || payment.userPhone || payment.customerPhone || 'N/A';
    const userPhone = formatPhoneWithCountryCode(rawPhone);
    const merchantTxnNo = payment.merchant_txn_no || payment.merchantTxnNo || 'N/A';
    const gatewayTxnId = payment.gateway_txn_id || payment.gatewayTxnId || payment.gateway_payment_id || payment.gatewayPaymentId || merchantTxnNo;
    const amount = payment.amount || '0.00';
    const paymentMode = payment.payment_mode || payment.paymentMode || (payment.gateway || 'ICICI').toUpperCase();
    const paidAtStr = formatPaidAt(payment.paid_at || payment.paidAt);

       let priceType = payment.price_type || payment.priceType;
    let selfPacedPrice = 'N/A';
    let liveOnlinePrice = 'N/A';
    let selectedMode = 'Self Paced';

    const courseId = payment.course_id || payment.courseId;
    let course = null;
    if (courseId) {
      try {
        course = await courseRepository.findById(courseId);
      } catch (e) {
        console.error('[Student Email] Could not fetch course details:', e);
      }
    }

    if (!priceType && course) {
      if (course.live_price && Math.abs(Number(amount) - Number(course.live_price)) < (Number(course.live_price) * 0.5)) {
        priceType = 'live_online';
      } else {
        priceType = 'self_paced';
      }
    }

    if (priceType === 'live_online') {
      selectedMode = 'Live Online';
      liveOnlinePrice = course?.live_price ? `₹${course.live_price}` : `₹${amount}`;
      selfPacedPrice = 'NO';
    } else {
      selectedMode = 'Self Paced';
      selfPacedPrice = course?.price ? `₹${course.price}` : `₹${amount}`;
      liveOnlinePrice = 'NO';
    }

    const subject = `🎉 Payment Successfull | Course Enrollment Confirmed - OnlineITGuru`;

    const text = `Dear ${userName},\n\n` +
      `We are pleased to inform you that we have successfully received your payment. Your course enrollment has been confirmed, and your access to the OnlineITGuru learning platform is now active.\n\n` +
      `You may log in to your account at any time and begin your learning journey immediately.\n\n` +
      `Transaction Details:\n\n` +
      `Transaction ID: ${gatewayTxnId}\n` +
      `Order ID: ${merchantTxnNo}\n` +
      `Course Name: ${courseTitle}\n` +
      `Selected Mode: ${selectedMode}\n` +
      `Self Paced Price: ${selfPacedPrice}\n` +
      `Live Online Price: ${liveOnlinePrice}\n` +
      `Amount Paid: ₹${amount}\n` +
      `Payment Method: ${paymentMode}\n` +
      `Payment Date & Time: ${paidAtStr}\n\n` +
      `Thank you for choosing OnlineITGuru. We wish you great success in your learning journey!\n\n` +
      `Best regards,\n` +
      `OnlineITGuru Team`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; padding: 24px; text-align: center;">
          <h2 style="margin: 0; font-size: 22px; font-weight: 700;">🎉 Course Enrollment Confirmed!</h2>
          <p style="margin: 6px 0 0 0; opacity: 0.9; font-size: 14px;">Welcome to OnlineITGuru</p>
        </div>
        <div style="padding: 24px; color: #1e293b; font-size: 15px; line-height: 1.6;">
          <p style="margin-top: 0;">Dear <strong>${escapeHtml(userName)}</strong>,</p>
          <p>We have successfully received your payment. Your course enrollment for <strong>${escapeHtml(courseTitle)}</strong> has been confirmed, and your access to the OnlineITGuru learning platform is now active.</p>
          <p>You may log in to your account at any time and begin your learning journey immediately.</p>

          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <h3 style="margin-top: 0; font-size: 16px; color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;">Transaction Details</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr><td style="padding: 6px 0; color: #64748b; width: 160px; font-weight: 600;">Transaction ID:</td><td style="font-weight: 700; color: #0f172a;">${escapeHtml(gatewayTxnId)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Order ID:</td><td style="font-weight: 700; color: #0f172a;">${escapeHtml(merchantTxnNo)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Course Name:</td><td style="font-weight: 700; color: #0f172a;">${escapeHtml(courseTitle)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Selected Mode:</td><td><span style="background-color: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 12px; border: 1px solid #fde68a;">${escapeHtml(selectedMode)}</span></td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Self Paced Price:</td><td style="color: #475569; font-weight: 600;">${escapeHtml(selfPacedPrice)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Live Online Price:</td><td style="color: #475569; font-weight: 600;">${escapeHtml(liveOnlinePrice)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Amount Paid:</td><td style="font-weight: 800; color: #059669;">₹${escapeHtml(amount)} INR</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Payment Method:</td><td style="font-weight: 700; color: #0f172a;">${escapeHtml(paymentMode)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Payment Date & Time:</td><td style="font-weight: 600; color: #475569;">${escapeHtml(paidAtStr)}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Phone Number:</td><td style="font-weight: 700; color: #0f172a;">${escapeHtml(userPhone)}</td></tr>
            </table>
          </div>

          <p>Thank you for choosing OnlineITGuru. We wish you great success in your learning journey!</p>

          <p style="margin-bottom: 0;">Best regards,<br><strong>OnlineITGuru Team</strong></p>
        </div>
        <div style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
          Automated payment confirmation generated by OnlineITGuru Platform
        </div>
      </div>
    `;

    await mailService.sendMail({
      to: userEmail,
      subject,
      text,
      html
    });
    console.log(`[Student Email] Confirmation successfully sent to student: ${userEmail}`);
  } catch (err) {
    console.error('[Student Email] Failed to send email confirmation to student:', err);
  }
}

async function sendPaymentSuccessEmail(payment) {
  if (!payment) return;

  const courseTitle = payment.course_title || payment.courseTitle || 'Online IT Guru Course';
  const userName = payment.customer_name || payment.userName || 'Student';
  const userEmail = payment.customer_email || payment.userEmail || 'N/A';
  const rawPhone = payment.customer_phone || payment.user_phone || payment.userPhone || payment.customerPhone || 'N/A';
  const userPhone = formatPhoneWithCountryCode(rawPhone);
  const merchantTxnNo = payment.merchant_txn_no || payment.merchantTxnNo || 'N/A';
  const amount = payment.amount || '0.00';
  const gateway = (payment.gateway || 'ICICI').toUpperCase();
  const paidAtStr = formatPaidAt(payment.paid_at || payment.paidAt);

   let priceType = payment.price_type || payment.priceType;
  let selfPacedPrice = 'N/A';
  let liveOnlinePrice = 'N/A';
  let selectedMode = 'Self Paced';

  const courseId = payment.course_id || payment.courseId;
  let course = null;
  if (courseId) {
    try {
      course = await courseRepository.findById(courseId);
    } catch (e) {
      console.error('[Payment Email] Could not fetch course details:', e);
    }
  }

  if (!priceType && course) {
    if (course.live_price && Math.abs(Number(amount) - Number(course.live_price)) < (Number(course.live_price) * 0.5)) {
      priceType = 'live_online';
    } else {
      priceType = 'self_paced';
    }
  }

  if (priceType === 'live_online') {
    selectedMode = 'Live Online';
    liveOnlinePrice = course?.live_price ? `₹${course.live_price}` : `₹${amount}`;
    selfPacedPrice = 'NO';
  } else {
    selectedMode = 'Self Paced';
    selfPacedPrice = course?.price ? `₹${course.price}` : `₹${amount}`;
    liveOnlinePrice = 'NO';
  }


  // 1. Send Admin Email Notification
  try {
    const toEmail = 'info@onlineitguru.com';
    const subject = `💰 Successful Payment: ${courseTitle} (${userName})`;
    const text = `New Payment Received!\n\nStudent Name: ${userName}\nStudent Email: ${userEmail}\nStudent Phone: ${userPhone}\nCourse: ${courseTitle}\nTraining Mode: ${selectedMode}\nSelf Paced Price: ${selfPacedPrice}\nLive Online Price: ${liveOnlinePrice}\nAmount Paid: ₹${amount}\nTxn No: ${merchantTxnNo}\nGateway: ${gateway}\nDate: ${paidAtStr}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); color: #ffffff; padding: 24px; text-align: center;">
          <h2 style="margin: 0; font-size: 22px; font-weight: 800;">🎉 Payment Successful </h2>
          <p style="margin: 6px 0 0 0; opacity: 0.9; font-size: 14px;">OnlineITGuru Payment Notification</p>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <h3 style="color: #4f46e5; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; font-size: 16px; margin-top: 0;">Student Details</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
            <tr><td style="padding: 6px 0; color: #64748b; width: 160px; font-weight: 600;">Full Name:</td><td style="font-weight: 700; color: #0f172a;">${userName}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Email Address:</td><td><a href="mailto:${userEmail}" style="color: #2563eb; font-weight: 600; text-decoration: none;">${userEmail}</a></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Phone Number:</td><td><a href="tel:${userPhone}" style="color: #2563eb; font-weight: 600; text-decoration: none;">${userPhone}</a></td></tr>
          </table>

          <h3 style="color: #4f46e5; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; font-size: 16px;">Course & Pricing Breakdown</h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 6px 0; color: #64748b; width: 160px; font-weight: 600;">Course Title:</td><td style="font-weight: 700; color: #0f172a;">${courseTitle}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Selected Mode:</td><td><span style="background-color: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 12px; border: 1px solid #fde68a;">${selectedMode}</span></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Self Paced Price:</td><td style="color: #475569; font-weight: 600;">${selfPacedPrice}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Live Online Price:</td><td style="color: #475569; font-weight: 600;">${liveOnlinePrice}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Total Amount Paid:</td><td style="color: #059669; font-weight: 800; font-size: 18px;">₹${amount} INR</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Merchant Txn No:</td><td><code style="background-color: #f1f5f9; padding: 3px 6px; border-radius: 4px; font-family: monospace; color: #475569; font-weight: 700;">${merchantTxnNo}</code></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Payment Gateway:</td><td><span style="background-color: #eff6ff; color: #1d4ed8; padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 12px;">${gateway}</span></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b; font-weight: 600;">Date & Time:</td><td style="color: #475569;">${paidAtStr}</td></tr>
          </table>
        </div>
        <div style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
          Automated notification generated by OnlineITGuru Platform
        </div>
      </div>
    `;

    await mailService.sendMail({
      to: toEmail,
      subject,
      text,
      html
    });
    console.log(`[Payment Email] Notification successfully sent to ${toEmail} for txn: ${merchantTxnNo}`);
  } catch (err) {
    console.error('[Payment Email] Failed to send admin notification email:', err.message || err);
  }

  // 2. Send Confirmation Email directly to the Student
  try {
    await sendStudentPaymentEmail(payment);
  } catch (err) {
    console.error('[Payment Email] Failed to send student confirmation email:', err.message || err);
  }
}

function stringifyJson(value) {
  return JSON.stringify(value);
}

function mapPayment(payment) {
  if (!payment) {
    return null;
  }

  return {
    id: payment.id,
    userId: payment.user_id,
    userName: payment.user_name,
    userEmail: payment.user_email,
    userPhone: payment.user_phone,
       priceType: payment.price_type,
    courseId: payment.course_id,
    courseTitle: payment.course_title,
    courseSlug: payment.course_slug,
    merchantTxnNo: payment.merchant_txn_no,
    gateway: payment.gateway,
    amount: payment.amount,
    currencyCode: payment.currency_code,
    status: payment.status,
    gatewayTxnId: payment.gateway_txn_id,
    gatewayPaymentId: payment.gateway_payment_id,
    paymentMode: payment.payment_mode,
    paymentInstrument: payment.payment_instrument,
    secureHashVerified: Boolean(payment.secure_hash_verified),
    failureReason: payment.failure_reason,
    paidAt: payment.paid_at,
    createdAt: payment.created_at,
    updatedAt: payment.updated_at
  };
}

function generateMerchantTxnNo() {
  return `OIG${Date.now().toString(36)}${randomBytes(3).toString('hex')}`.toUpperCase().slice(0, 20);
}

function formatAmount(amount) {
  const number = Number(amount);

  if (!Number.isFinite(number) || number <= 0) {
    throw new AppError(400, 'Valid course amount is required');
  }

  return number.toFixed(2);
}

function getCourseAmount(course, priceType) {
  const amount = priceType === 'live_online' ? course.live_price : course.price;
  return formatAmount(amount);
}

function getSuccessFromPgResponse(payload) {
  const responseCode = String(payload.responseCode || payload.txnResponseCode || '').toUpperCase();
  const txnStatus = String(payload.txnStatus || '').toUpperCase();

  return responseCode === '000' || responseCode === '0000' || txnStatus === 'SUC';
}

function getPaidAt(payload) {
  const value = String(payload.paymentDateTime || payload.txnDateTime || payload.statusDateTime || '').trim();

  if (!/^\d{14}$/.test(value)) {
    return null;
  }

  const iso = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T${value.slice(8, 10)}:${value.slice(10, 12)}:${value.slice(12, 14)}+05:30`;
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? null : date;
}

function buildRedirectUrl(initiateResponse) {
  if (!initiateResponse.redirectURI || !initiateResponse.tranCtx) {
    return null;
  }

  const url = new URL(initiateResponse.redirectURI);
  url.searchParams.set('tranCtx', initiateResponse.tranCtx);
  return url.toString();
}

async function initiateIciciPayment(payload) {
  const course = await courseRepository.findById(payload.courseId);

  if (!course) {
    throw new AppError(404, 'Course not found');
  }

  const paymentId = randomUUID();
  const merchantTxnNo = generateMerchantTxnNo();
  
  let amount = getCourseAmount(course, payload.priceType || 'self_paced');
  if (payload.amount !== undefined && payload.amount !== null) {
    const numAmount = Number(payload.amount);
    if (!Number.isNaN(numAmount) && numAmount > 0) {
      amount = numAmount.toFixed(2);
    }
  }

  const requestPacket = {
    merchantId: env.ICICI_PG_MERCHANT_ID,
    merchantTxnNo,
    amount,
    currencyCode: env.ICICI_PG_CURRENCY_CODE,
    payType: env.ICICI_PG_PAY_TYPE,
    customerEmailID: payload.email,
    transactionType: 'SALE',
    txnDate: formatPgDate(),
    returnURL: env.ICICI_PG_RETURN_URL,
    customerMobileNo: payload.phone || '',
    customerName: payload.name,
    addlParam1: paymentId,
    addlParam2: payload.courseId
  };

  if (env.ICICI_PG_AGGREGATOR_ID) {
    requestPacket.aggregatorID = env.ICICI_PG_AGGREGATOR_ID;
  }

  requestPacket.secureHash = generateSecureHash(requestPacket, env.ICICI_PG_SECRET_KEY);

  const payment = await paymentRepository.create({
    id: paymentId,
    userId: null,
    courseId: payload.courseId,
    customerName: payload.name,
    customerEmail: payload.email,
    customerPhone: payload.phone,
      priceType: payload.priceType || 'self_paced',
    merchantTxnNo,
    gateway: 'icici',
    amount,
    currencyCode: env.ICICI_PG_CURRENCY_CODE,
    status: 'initiated',
    paymentRequest: stringifyJson(requestPacket),
    initiateResponse: null
  });

  let responsePayload;

  try {
    const response = await fetch(env.ICICI_PG_INITIATE_SALE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: stringifyJson(requestPacket)
    });

    responsePayload = await response.json();
  } catch (error) {
    await paymentRepository.updateInitiateResponse(paymentId, {
      status: 'initiate_failed',
      initiateResponse: stringifyJson({ message: error.message }),
      failureReason: error.message
    });

    throw new AppError(502, 'Unable to initiate payment with ICICI PG');
  }

  const responseHashVerified = verifySecureHash(responsePayload, env.ICICI_PG_SECRET_KEY);
  const paymentUrl = buildRedirectUrl(responsePayload);
  const initiated = responsePayload.responseCode === 'R1000' && paymentUrl && responseHashVerified;

  const updatedPayment = await paymentRepository.updateInitiateResponse(paymentId, {
    status: initiated ? 'redirect_pending' : 'initiate_failed',
    initiateResponse: stringifyJson({
      ...responsePayload,
      secureHashVerified: responseHashVerified,
      paymentUrl
    }),
    failureReason: initiated ? null : responsePayload.responseDescription || 'ICICI payment initiation failed'
  });

  if (!initiated) {
    throw new AppError(502, 'ICICI payment initiation failed', responsePayload);
  }

  return {
    payment: mapPayment(updatedPayment || payment),
    paymentUrl,
    merchantTxnNo,
    course: {
      id: course.id,
      title: course.title,
      slug: course.slug
    }
  };
}

async function handleIciciCallback(payload) {
  const merchantTxnNo = payload.merchantTxnNo;

  if (!merchantTxnNo) {
    throw new AppError(400, 'merchantTxnNo is required in payment callback');
  }

  const existingPayment = await paymentRepository.findByMerchantTxnNo(merchantTxnNo);

  if (!existingPayment) {
    throw new AppError(404, 'Payment not found for callback');
  }

  const secureHashVerified = verifySecureHash(payload, env.ICICI_PG_SECRET_KEY);
  const success = secureHashVerified && getSuccessFromPgResponse(payload);
  const status = success ? 'paid' : 'failed';

  let payment = await paymentRepository.updateCallback(existingPayment.id, {
    status,
    gatewayTxnId: payload.txnID,
    gatewayPaymentId: payload.paymentID || payload.txnAuthID,
    paymentMode: payload.paymentMode,
    paymentInstrument: payload.paymentInstId,
    callbackResponse: stringifyJson(payload),
    secureHashVerified,
    failureReason: success ? null : payload.respDescription || 'Payment failed or hash verification failed',
    paidAt: success ? getPaidAt(payload) || new Date() : null
  });

  let enrollment = null;

  if (success) {
    const user = await userService.findOrCreatePaymentUser({
      name: existingPayment.customer_name,
      email: existingPayment.customer_email,
      phone: existingPayment.customer_phone
    });

    await paymentRepository.assignUser(existingPayment.id, user.id);

    enrollment = await paymentRepository.createEnrollment({
      userId: user.id,
      courseId: existingPayment.course_id,
      paymentId: existingPayment.id
    });
    payment = await paymentRepository.findById(existingPayment.id);
    
    // Trigger notification email to info@onlineitguru.com
    sendPaymentSuccessEmail(payment);
  }

  return {
    payment: mapPayment(payment),
    enrollment,
    success
  };
}

async function checkIciciPaymentStatus(merchantTxnNo) {
  const payment = await paymentRepository.findByMerchantTxnNo(merchantTxnNo);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  const statusRequest = {
    merchantId: env.ICICI_PG_MERCHANT_ID,
    merchantTxnNo,
    originalTxnNo: payment.gateway_txn_id || merchantTxnNo,
    transactionType: 'STATUS'
  };

  statusRequest.secureHash = generateSecureHash(statusRequest, env.ICICI_PG_SECRET_KEY);

  const response = await fetch(env.ICICI_PG_COMMAND_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams(statusRequest)
  });

  const statusPayload = await response.json();
  const success = getSuccessFromPgResponse(statusPayload);

  let updatedPayment = await paymentRepository.updateStatusResponse(payment.id, {
    status: success ? 'paid' : payment.status,
    statusResponse: stringifyJson(statusPayload),
    gatewayTxnId: statusPayload.txnID,
    gatewayPaymentId: statusPayload.paymentID || statusPayload.txnAuthID,
    paymentMode: statusPayload.paymentMode,
    failureReason: success ? null : statusPayload.txnRespDescription || statusPayload.respDescription,
    paidAt: success ? getPaidAt(statusPayload) || new Date() : null
  });

  if (success) {
    let userId = payment.user_id;

    if (!userId) {
      const user = await userService.findOrCreatePaymentUser({
        name: payment.customer_name,
        email: payment.customer_email,
        phone: payment.customer_phone
      });
      userId = user.id;
      await paymentRepository.assignUser(payment.id, userId);
      updatedPayment = await paymentRepository.findById(payment.id);
    }

    await paymentRepository.createEnrollment({
      userId,
      courseId: payment.course_id,
      paymentId: payment.id
    });

    // Trigger notification email to info@onlineitguru.com
    sendPaymentSuccessEmail(updatedPayment || payment);
  }

  return {
    payment: mapPayment(updatedPayment),
    statusResponse: statusPayload
  };
}

async function completePaidUserProfile(paymentId, payload) {
  const payment = await paymentRepository.findById(paymentId);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (payment.status !== 'paid' || !payment.user_id) {
    throw new AppError(400, 'Profile can be completed only after successful payment');
  }

  if (payment.user_email !== payload.email) {
    throw new AppError(403, 'Email does not match this payment');
  }

  const user = await userService.updateUser(
    payment.user_id,
    {
      name: payload.name,
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      password: payload.password,
      status: 'active'
    },
    payment.user_id
  );

  return {
    user,
    payment: mapPayment(await paymentRepository.findById(paymentId))
  };
}

async function getPaymentById(id) {
  const payment = await paymentRepository.findById(id);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  return mapPayment(payment);
}

module.exports = {
  initiateIciciPayment,
  handleIciciCallback,
  checkIciciPaymentStatus,
  getPaymentById,
  completePaidUserProfile,
  sendPaymentSuccessEmail
};
