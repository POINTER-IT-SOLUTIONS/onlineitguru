const THREE_DIGIT_COUNTRY_CODES = new Set([
  '212', '213', '216', '230', '233', '234', '254', '255', '256', '260',
  '263', '351', '352', '353', '354', '358', '370', '371', '372', '373',
  '374', '375', '380', '381', '385', '386', '387', '389', '420', '421',
  '501', '502', '503', '504', '505', '506', '507', '509', '591', '593',
  '595', '598', '673', '852', '853', '855', '856', '880', '886', '960',
  '961', '962', '963', '964', '965', '966', '967', '968', '971', '972',
  '973', '974', '975', '976', '977', '992', '993', '994', '995', '996', '998'
]);

const TWO_DIGIT_COUNTRY_CODES = new Set([
  '20', '27', '30', '31', '32', '33', '34', '36', '39', '40',
  '41', '43', '44', '45', '46', '47', '48', '49', '51', '52',
  '53', '54', '55', '56', '57', '58', '60', '61', '62', '63',
  '64', '65', '66', '81', '82', '84', '86', '90', '91', '92',
  '93', '94', '95', '98'
]);

const ONE_DIGIT_COUNTRY_CODES = new Set(['1', '7']);

/**
 * Clean subscriber number by stripping national leading zero '0' if present
 */
function cleanSubscriberNumber(subStr) {
  let sub = String(subStr || '').replace(/\D/g, '');
  if (sub.startsWith('0') && sub.length > 7) {
    sub = sub.slice(1);
  }
  return sub;
}

/**
 * Normalizes any phone number into standard international format (+<CC> <SubscriberNumber>).
 *
 * @param {string|number} rawPhone
 * @param {string|number} [rawCountryCode]
 * @returns {string} Formatted phone string or 'N/A'
 */
function normalizePhoneNumber(rawPhone, rawCountryCode = null) {
  if (!rawPhone || rawPhone === 'N/A' || rawPhone === 'null' || rawPhone === 'undefined') {
    return 'N/A';
  }

  const phoneStr = String(rawPhone).trim();
  const ccStr = rawCountryCode ? String(rawCountryCode).trim() : null;

  if (!phoneStr) return 'N/A';

  // 1) Phone string already starts with '+'
  if (phoneStr.startsWith('+')) {
    const digits = phoneStr.slice(1).replace(/\D/g, '');
    if (!digits) return phoneStr;

    let cc = '';
    let subscriber = '';

    if (digits.length >= 7 && THREE_DIGIT_COUNTRY_CODES.has(digits.slice(0, 3))) {
      cc = digits.slice(0, 3);
      subscriber = cleanSubscriberNumber(digits.slice(3));
    } else if (digits.length >= 6 && TWO_DIGIT_COUNTRY_CODES.has(digits.slice(0, 2))) {
      cc = digits.slice(0, 2);
      subscriber = cleanSubscriberNumber(digits.slice(2));
    } else if (digits.length >= 7 && ONE_DIGIT_COUNTRY_CODES.has(digits.slice(0, 1))) {
      cc = digits.slice(0, 1);
      subscriber = cleanSubscriberNumber(digits.slice(1));
    }

    if (cc && subscriber) {
      return `+${cc} ${subscriber}`;
    }
    return `+${digits}`;
  }

  // 2) Explicit country code provided
  if (ccStr) {
    const ccDigits = ccStr.replace(/\D/g, '');
    let phoneDigits = phoneStr.replace(/\D/g, '');

    if (ccDigits && phoneDigits.startsWith(ccDigits) && phoneDigits.length > ccDigits.length + 4) {
      phoneDigits = phoneDigits.slice(ccDigits.length);
    }
    phoneDigits = cleanSubscriberNumber(phoneDigits);

    const formattedCc = ccStr.startsWith('+') ? ccStr : `+${ccDigits}`;
    return phoneDigits ? `${formattedCc} ${phoneDigits}` : formattedCc;
  }

  // 3) Only phoneStr provided (no '+' prefix, no explicit countryCode)
  let digits = phoneStr.replace(/\D/g, '');
  if (!digits) return phoneStr;

  // Standard 10-digit number or 11-digit starting with '0' without CC (defaults to India +91)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return `+91 ${digits}`;
  }

  let cc = '';
  let subscriber = '';

  if (digits.length >= 10 && THREE_DIGIT_COUNTRY_CODES.has(digits.slice(0, 3))) {
    cc = digits.slice(0, 3);
    subscriber = cleanSubscriberNumber(digits.slice(3));
  } else if (digits.length >= 9 && TWO_DIGIT_COUNTRY_CODES.has(digits.slice(0, 2))) {
    cc = digits.slice(0, 2);
    subscriber = cleanSubscriberNumber(digits.slice(2));
  } else if (digits.length === 11 && ONE_DIGIT_COUNTRY_CODES.has(digits.slice(0, 1))) {
    cc = digits.slice(0, 1);
    subscriber = cleanSubscriberNumber(digits.slice(1));
  }

  if (cc && subscriber) {
    return `+${cc} ${subscriber}`;
  }

  // Fallback for long digit string without matching prefix
  if (digits.length > 10) {
    return `+${digits}`;
  }

  return phoneStr;
}

module.exports = {
  normalizePhoneNumber,
  formatPhoneWithCountryCode: normalizePhoneNumber
};
