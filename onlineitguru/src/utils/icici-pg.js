const crypto = require('crypto');

function normalizeValue(value) {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

function getHashText(payload) {
  return Object.keys(payload)
    .filter((key) => key !== 'secureHash')
    .sort()
    .map((key) => normalizeValue(payload[key]))
    .filter((value) => value !== '')
    .join('');
}

function generateSecureHash(payload, secretKey) {
  return crypto.createHmac('sha256', secretKey).update(getHashText(payload), 'ascii').digest('hex').toLowerCase();
}

function verifySecureHash(payload, secretKey) {
  const receivedHash = normalizeValue(payload.secureHash).toLowerCase();

  if (!receivedHash) {
    return false;
  }

  const expectedHash = generateSecureHash(payload, secretKey);

  try {
    return crypto.timingSafeEqual(Buffer.from(receivedHash, 'hex'), Buffer.from(expectedHash, 'hex'));
  } catch (error) {
    return false;
  }
}

function formatPgDate(date = new Date()) {
  const str = date.toLocaleString('en-CA', { timeZone: 'Asia/Kolkata', hour12: false });
  return str.replace(/[^0-9]/g, '').slice(0, 14);
}

module.exports = {
  generateSecureHash,
  verifySecureHash,
  formatPgDate
};
