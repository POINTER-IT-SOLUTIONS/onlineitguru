const publicRepository = require('../repositories/public.repository');
const upcomingBatchRepository = require('../repositories/upcoming-batch.repository');
const chatRepository = require('../repositories/chat.repository');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const AppError = require('../utils/app-error');

const rateLimitStore = new Map();
const responseCache = new Map();
const MAX_CACHE_ENTRIES = 500;

const FAST_PATH_MESSAGES = new Set([
  'fees & discounts',
  'next batch dates',
  'upcoming cohort',
  'book a free demo',
  'explore top courses',
  'upcoming batches',
  'corporate training',
  'talk to a advisor',
  '100% job assistance',
  'self-paced',
  'self paced',
  'live instructor led',
  'live instructor-led',
  'live instructor led courses'
]);

const STOP_WORDS = new Set([
  'about', 'access', 'advisor', 'after', 'agent', 'all', 'also', 'amount', 'and', 'any',
  'are', 'ask', 'asking', 'assistance', 'available', 'batch', 'batches', 'beginner',
  'beginners', 'best', 'book', 'brochure', 'call', 'callback', 'can', 'career',
  'certificate', 'certification', 'certifications', 'class', 'classes', 'cohort', 'cohorts', 'company',
  'complete', 'contact', 'corporate', 'cost', 'could', 'Advisor', 'Advisor',
  'coupon', 'course', 'courses', 'date', 'dates', 'day', 'days', 'demo', 'detail',
  'details', 'difference', 'discount', 'discounts', 'do', 'does', 'duration', 'eligibility',
  'eligible', 'email', 'emi', 'enquire', 'enquiry', 'enroll', 'enrol', 'enterprise',
  'experience', 'explore', 'fee', 'fees', 'for', 'format', 'free', 'fresher', 'freshers',
  'from', 'get', 'give', 'good', 'great', 'group', 'have', 'help', 'here', 'hours', 'how',
  'human', 'info', 'information', 'inquire', 'inquiry', 'installment', 'installments',
  'instructor', 'interested', 'interview', 'is', 'it', 'job', 'join', 'know', 'learn',
  'learning', 'level', 'lifetime', 'like', 'list', 'live', 'long', 'looking', 'me',
  'mentor', 'missed', 'mode', 'module', 'modules', 'month', 'months', 'more', 'much',
  'need', 'new', 'next', 'no', 'number', 'offer', 'offered', 'offering', 'offers', 'ok',
  'okay', 'online', 'or', 'paced', 'paid', 'pay', 'payment', 'pdf', 'phone', 'placement',
  'plan', 'plans', 'please', 'popular', 'prerequisite', 'prerequisites', 'price', 'pricing',
  'program', 'programs', 'project', 'projects', 'provide', 'question', 'questions', 'quote',
  'recommend', 'recording', 'recordings', 'regarding', 'register', 'request', 'resume',
  'roadmap', 'schedule', 'scholarship', 'self', 'session', 'sessions', 'should', 'show',
  'skill', 'skills', 'some', 'start', 'student', 'suggest', 'support', 'syllabus', 'take',
  'talk', 'teach', 'team', 'tell', 'thank', 'thanks', 'that', 'the', 'there', 'this',
  'time', 'timing', 'timings', 'to', 'top', 'topic', 'topics', 'trainer', 'training',
  'trial', 'upcoming', 'want', 'week', 'weekday', 'weekend', 'weeks', 'what', 'when',
  'which', 'who', 'why', 'will', 'with', 'working', 'would', 'yes', 'you', 'your'
]);

const GENERIC_TOPIC_WORDS = new Set([
  'development', 'developer', 'engineer', 'engineering', 'analytics', 'analysis',
  'management', 'manager', 'architecture', 'architect', 'fundamentals', 'advanced',
  'basic', 'basics', 'master', 'masters', 'specialist', 'expert', 'technology', 'tech'
]);

const GREETING_WORDS = new Set([
  'hi', 'hello', 'hey', 'hii', 'hola', 'namaste', 'good morning', 'good evening', 'good afternoon'
]);

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash'
];

function checkRateLimit(clientKey) {
  const now = Date.now();
  const windowMs = env.CHAT_RATE_LIMIT_WINDOW_MS;
  const maxRequests = env.CHAT_RATE_LIMIT_MAX;

  const entry = rateLimitStore.get(clientKey);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(clientKey, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
    if (entry.count > maxRequests) {
      throw new AppError(
        429,
        'You have sent quite a few messages. Please share your phone or email below and an Academic Advisor will reach out right away.'
      );
    }
  }

  // Prevent unbounded memory growth across anonymous sessions
  if (rateLimitStore.size > 5000) {
    for (const [key, val] of rateLimitStore.entries()) {
      if (val.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }
}

function cleanField(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || /^(null|undefined|n\/a|none|-)$/i.test(s)) return null;
  return s;
}

function formatDuration(val) {
  const cleaned = cleanField(val);
  if (!cleaned) return null;
  return /^\d+$/.test(cleaned) ? `${cleaned} Hours` : cleaned;
}

function stripHtml(value) {
  if (!value) return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function formatPrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return null;
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDate(dateVal) {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isUpcomingBatch(batch) {
  const start = batch?.startDate || batch?.start_date;
  if (!start) return true;
  const batchDate = new Date(start);
  if (Number.isNaN(batchDate.getTime())) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  batchDate.setHours(0, 0, 0, 0);
  return batchDate.getTime() > today.getTime();
}

function pickUpcomingBatches(courseBatches, publicBatches, courseId) {
  const own = Array.isArray(courseBatches) ? courseBatches : [];
  const globalBatches = (Array.isArray(publicBatches) ? publicBatches : []).filter(
    (batch) => !batch.courseId && !batch.course_id
  );
  const seen = new Set();
  return [...own, ...globalBatches]
    .filter((batch) => {
      if (!batch || seen.has(batch.id) || !isUpcomingBatch(batch)) return false;
      if (courseId && batch.courseId && batch.courseId !== courseId) return false;
      if (courseId && batch.course_id && batch.course_id !== courseId) return false;
      seen.add(batch.id);
      return true;
    })
    .slice(0, 4);
}

function extractSearchTokens(message) {
  return String(message || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token) && !GREETING_WORDS.has(token));
}

function extractSearchKeyword(message) {
  const tokens = extractSearchTokens(message);
  return tokens.slice(0, 3).join(' ').trim();
}

function toTitleCase(text) {
  return String(text || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (['ai', 'ml', 'aws', 'sap', 'gcp', 'sql', 'qa', 'it', 'ui', 'ux', 'bi', 'rpa', 'genai', 'llm'].includes(word.toLowerCase())) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function detectIntents(message) {
  const text = String(message || '').toLowerCase();
  return {
    fees: /\b(fee|fees|price|pricing|cost|discount|offer|emi|installment|scholarship|pay|amount)\b/.test(text),
    liveFees:
      /\b(live\s*(fee|fees|price|pricing|cost|amount)|instructor[- ]?led\s*(fee|fees|price|cost)|live\s*class(es)?\s*(fee|fees|price)|actual\s*live)\b/.test(text) ||
      (/\blive\b/.test(text) && /\b(fee|fees|price|pricing|cost|amount)\b/.test(text)),
    batches: /\b(batch|batches|cohort|cohorts|date|dates|timing|timings|schedule|weekend|weekday|upcoming|start|when)\b/.test(text),
    syllabus: /\b(syllabus|curriculum|topics|modules|content|duration|hours|project|projects|download|brochure)\b/.test(text),
    counselor: /\b(demo|trial|counselor|counsellor|advisor|call|callback|talk|human|agent|contact|enroll|enrol|join|register)\b/.test(text),
    career: /\b(job|placement|career|certificate|certification|interview|resume|support|assistance)\b/.test(text),
    corporate: /\b(corporate|company|team|enterprise|group|bulk|employees)\b/.test(text),
    explore: /\b(explore|recommend|suggest|popular|top|list|which course|courses|program)\b/.test(text),
    prerequisites: /\b(prerequisite|prerequisites|eligibility|eligible|beginner|fresher|coding|programming|background|experience|non-it)\b/.test(text),
    recordings: /\b(recording|recordings|recorded|missed|lifetime|access|lms|replay)\b/.test(text),
    format: /\b(self[- ]?paced|instructor[- ]?led|difference between|live vs|online vs|mode)\b/.test(text)
  };
}

function shouldAskForLead({ intents, history, message }) {
  const text = String(message || '').toLowerCase();
  const priorUserTurns = (history || []).filter((item) => item.role === 'user').length;

  if (
    intents.counselor ||
    /\b(download|pdf|brochure|discount|coupon|quote|call me|callback)\b/.test(text)
  ) {
    return {
      askForLead: true,
      leadPromptTitle: intents.syllabus
        ? 'Get the syllabus & fee brochure'
        : 'Speak with a course advisor'
    };
  }

  // Collect visitor details after the first useful answer (fees, follow-ups)
  if (intents.fees || priorUserTurns >= 1) {
    return {
      askForLead: true,
      leadPromptTitle: intents.fees
        ? 'Get the latest offer & a callback'
        : 'Want personalized batch timings & a callback?'
    };
  }

  return { askForLead: false, leadPromptTitle: null };
}

async function safeQuery(promise, fallback, label) {
  try {
    return await promise;
  } catch (err) {
    logger.warn({ err: err?.message, label }, 'Optional chat context query failed');
    return fallback;
  }
}

async function searchCoursesByMessage(message) {
  const tokens = extractSearchTokens(message);
  if (!tokens.length) {
    return { keyword: '', matchedCourses: [] };
  }

  const phrase = tokens.slice(0, 3).join(' ');
  const phraseMatches = await safeQuery(
    publicRepository.findCourses({ search: phrase, limit: 4, offset: 0 }),
    [],
    'findCoursesByPhrase'
  );

  if (phraseMatches.length) {
    return { keyword: phrase, matchedCourses: phraseMatches };
  }

  // Fallback: search specific tokens (e.g., "agentic" from "agentic development")
  const specificTokens = tokens
    .filter((t) => !GENERIC_TOPIC_WORDS.has(t))
    .sort((a, b) => b.length - a.length)
    .slice(0, 3);

  const searchTokens = specificTokens.length ? specificTokens : tokens.slice(0, 2);
  const seen = new Set();
  const combined = [];

  for (const token of searchTokens) {
    const rows = await safeQuery(
      publicRepository.findCourses({ search: token, limit: 4, offset: 0 }),
      [],
      `findCoursesByToken:${token}`
    );
    for (const row of rows) {
      if (!seen.has(row.id)) {
        seen.add(row.id);
        combined.push(row);
      }
      if (combined.length >= 4) break;
    }
    if (combined.length >= 4) break;
  }

  return { keyword: phrase, matchedCourses: combined };
}

async function loadGroundedContext({ courseSlug, courseTitle, resourceTitle, resourceType, message }) {
  let course = null;
  let sections = [];
  let batches = [];
  let matchingCourses = [];
  let featuredCourses = [];
  let categories = [];
  let hasKeywordMatch = false;

  const [globalOffer, keywordSearch] = await Promise.all([
    safeQuery(publicRepository.findActiveGlobalOffer(), null, 'findActiveGlobalOffer'),
    searchCoursesByMessage(message)
  ]);

  const chipMessage = isCourseModeChip(message);
  const keyword = chipMessage ? '' : keywordSearch.keyword;
  const matchedCourses = chipMessage ? [] : keywordSearch.matchedCourses;
  if (matchedCourses.length) {
    hasKeywordMatch = true;
    matchingCourses = matchedCourses;
  }

  // If the user explicitly asked about a course that matched our catalog,
  // prioritize that matched course over the previously visited journeyCourse.
  if (hasKeywordMatch && (!courseSlug || matchedCourses[0].slug !== courseSlug)) {
    course = await safeQuery(
      publicRepository.findCourseBySlug(matchedCourses[0].slug),
      matchedCourses[0],
      'findCourseByMatchedSlug'
    );
  } else if (courseSlug && !keyword) {
    // Only bind to the page/journey course when the user did not name a different topic
    course = await safeQuery(publicRepository.findCourseBySlug(courseSlug), null, 'findCourseBySlug');
  } else if (courseSlug && keyword) {
    // Check if the keyword refers to the current page course (e.g., asking about it by name)
    const pageCourse = await safeQuery(publicRepository.findCourseBySlug(courseSlug), null, 'findCourseBySlug');
    if (pageCourse) {
      const pageTitleLower = `${pageCourse.title || ''} ${pageCourse.slug || ''}`.toLowerCase();
      const mentionsPageCourse = extractSearchTokens(message).some((t) => pageTitleLower.includes(t));
      if (mentionsPageCourse) {
        course = pageCourse;
        hasKeywordMatch = true;
      }
    }
  }

  if (course) {
    const [courseSections, courseBatches, publicBatches, courseOffers] = await Promise.all([
      safeQuery(publicRepository.findCourseSections(course.id), [], 'findCourseSections'),
      safeQuery(
        upcomingBatchRepository.list({ courseId: course.id, publicOnly: true, limit: 20, offset: 0 }),
        [],
        'upcomingBatchRepository.listByCourse'
      ),
      safeQuery(
        upcomingBatchRepository.list({ publicOnly: true, limit: 100, offset: 0 }),
        [],
        'upcomingBatchRepository.listPublicForCourse'
      ),
      safeQuery(publicRepository.findCourseOffers(course.id), [], 'findCourseOffers')
    ]);
    sections = courseSections.slice(0, 12);
    batches = pickUpcomingBatches(courseBatches, publicBatches, course.id);
    const now = new Date();
    const activeCourseOffer = (courseOffers || []).find((o) => {
      if (!o.from_date || !o.to_date) return false;
      const from = new Date(o.from_date);
      const to = new Date(o.to_date);
      to.setHours(23, 59, 59, 999);
      return now >= from && now <= to;
    }) || null;
    course._activeOffer = activeCourseOffer || globalOffer || null;
  } else {
    const [pubBatches, featured, cats] = await Promise.all([
      safeQuery(
        upcomingBatchRepository.list({ publicOnly: true, limit: 100, offset: 0 }),
        [],
        'upcomingBatchRepository.listPublic'
      ),
      safeQuery(publicRepository.findFeaturedCourses(4), [], 'findFeaturedCourses'),
      safeQuery(publicRepository.findCategories(), [], 'findCategories')
    ]);
    batches = pickUpcomingBatches([], pubBatches, null);
    featuredCourses = featured;
    categories = cats;
  }

  return {
    course,
    sections,
    batches,
    matchingCourses,
    featuredCourses,
    categories,
    hasKeywordMatch,
    globalOffer,
    keyword,
    contextCourseTitle: courseTitle || null,
    resourceTitle: resourceTitle || null,
    resourceType: resourceType || null
  };
}

function formatBatchSummary(batches) {
  if (!batches || !batches.length) return [];
  return batches.slice(0, 3).map((b) => {
    const parts = [b.name || b.course_title || 'Upcoming Batch'];
    const start = formatDate(b.start_date);
    if (start) parts.push(`starts ${start}`);
    if (b.timing) parts.push(`${b.timing}${b.timezone ? ` (${b.timezone})` : ''}`);
    return parts.join(' • ');
  });
}

function extractSectionDetails(sections, maxTotalChars = 1800) {
  if (!sections || !sections.length) return [];
  const details = [];
  let totalChars = 0;

  for (const s of sections) {
    const title = (s.title || s.linked_section_title || '').trim();
    const rawContent = stripHtml(s.content);
    if (!title && !rawContent) continue;

    const snippet = rawContent ? rawContent.slice(0, 320) : '';
    const line = snippet ? `${title}: ${snippet}${rawContent.length > 320 ? '...' : ''}` : title;

    if (totalChars + line.length > maxTotalChars) break;
    details.push(line);
    totalChars += line.length;
  }

  return details;
}

const COURSE_PAGE_MODE_QUICK_REPLIES = ['Self-paced', 'Live instructor led'];
const COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES = [
  'Self-paced',
  'Live instructor led',
  'Talk to a Advisor'
];

function isCoursePagePath(pagePath, courseSlug) {
  const path = String(pagePath || '').split('?')[0].replace(/\/+$/, '') || '/';
  const slug = String(courseSlug || '').trim();
  if (!slug) return false;
  return path === `/${slug}` || path === `/courses/${slug}` || path === `/course/${slug}`;
}

function isCourseModeChip(message) {
  const text = String(message || '').trim().toLowerCase();
  return (
    text === 'self-paced' ||
    text === 'self paced' ||
    text === 'live instructor led' ||
    text === 'live instructor-led' ||
    text === 'live instructor led courses'
  );
}

function applyCourseModeChipIntents(message, intents) {
  const text = String(message || '').trim().toLowerCase();
  if (text === 'self-paced' || text === 'self paced') {
    return { ...intents, fees: true, liveFees: false, format: false };
  }
  if (text === 'live instructor led' || text === 'live instructor-led' || text === 'live instructor led courses') {
    return { ...intents, fees: true, liveFees: true, format: false };
  }
  return intents;
}

function buildCourseQuickReplies(course) {
  if (course) {
    return [
      'Fees & Discounts',
      'Upcoming Cohort',
      'Book a Free Demo',
      'Talk to a Advisor'
    ];
  }
  return [
    'Explore Top Courses',
    'Upcoming Cohort',
    'Corporate Training',
    'Talk to a Advisor'
  ];
}

function computeOfferPrice(basePrice, discountPct) {
  const base = Number(String(basePrice ?? '').replace(/[^0-9.]/g, ''));
  const pct = Number(discountPct);
  if (!Number.isFinite(base) || base <= 0) return null;
  if (Number.isFinite(pct) && pct > 0 && pct < 100) {
    return {
      original: Math.round(base),
      discounted: Math.round(base * (1 - pct / 100)),
      discountPct: Math.round(pct)
    };
  }
  return { original: Math.round(base), discounted: null, discountPct: null };
}

function formatTodaysOffer(calc, modeLabel) {
  if (!calc) return null;
  const actual = `₹${calc.original.toLocaleString('en-IN')}`;
  const prefix = modeLabel ? `Today's offer (${modeLabel})` : "Today's offer";
  if (calc.discounted) {
    return `${prefix} — Actual ${actual}, Discounted ₹${calc.discounted.toLocaleString('en-IN')}`;
  }
  return `${prefix} — Actual ${actual}`;
}

function buildRuleBasedAdvisorResponse({ message, context, intents, leadDecision }) {
  const {
    course,
    sections,
    batches,
    matchingCourses,
    featuredCourses,
    hasKeywordMatch,
    globalOffer,
    keyword,
    contextCourseTitle,
    resourceTitle
  } = context;
  const batchLines = formatBatchSummary(batches);
  const lines = [];
  const trimmedMsg = String(message || '').trim().toLowerCase();
  const isGreeting = GREETING_WORDS.has(trimmedMsg);

  const topicFromMessage = !isGreeting && keyword ? toTitleCase(keyword) : null;
  const activeTopic = course?.title || topicFromMessage || contextCourseTitle || null;
  let quickReplies = buildCourseQuickReplies(course || (activeTopic ? { title: activeTopic } : null));

  if (course) {
    const selfPacedPrice = formatPrice(course.price);
    const livePrice = formatPrice(course.live_price);
    const sectionTitles = sections
      .map((s) => s.title || s.linked_section_title)
      .filter(Boolean)
      .slice(0, 6);

    if (intents.fees || intents.liveFees) {
      const offer = course._activeOffer || globalOffer || null;
      const liveCalc = computeOfferPrice(course.live_price, offer?.live_price);
      const selfCalc = computeOfferPrice(course.price, offer?.price);

      if (intents.liveFees) {
        const liveLine = formatTodaysOffer(liveCalc, 'Live');
        lines.push(liveLine || `Live fee for **${course.title}** is available on request.`);
      } else {
        const selfLine = formatTodaysOffer(selfCalc, 'Self-Paced');
        lines.push(selfLine || `Self-paced fee for **${course.title}** is available on request.`);
        lines.push('Ask if you also want the live class price.');
      }
      if (isCourseModeChip(message)) {
        quickReplies = COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES;
      }
    } else if (intents.batches) {
      if (batchLines.length) {
        lines.push(`Upcoming batches for **${course.title}**:`);
        batchLines.forEach((b) => lines.push(`• ${b}`));
      } else {
        lines.push(
          `We run fresh weekday and weekend batches for **${course.title}** every week (flexible IST/EST/PST timezones).`
        );
      }
      lines.push('Share your preferred timing and our coordinator will confirm the earliest slot.');
    } else if (intents.syllabus) {
      const dur = formatDuration(course.duration);
      const proj = cleanField(course.live_projects);
      const fmt = cleanField(course.training_format);
      lines.push(`**${course.title}** covers core concepts to real-time hands-on implementation:`);
      if (dur) lines.push(`• Duration: ${dur}`);
      if (proj) lines.push(`• Live Projects: ${proj}`);
      if (fmt) lines.push(`• Mode: ${fmt}`);
      lines.push('Want the complete syllabus PDF sent to your email/WhatsApp?');
    } else if (intents.prerequisites) {
      lines.push(`**${course.title}** is designed to take learners from fundamentals to job-ready skills.`);
      lines.push('• Suitable for both beginners/freshers and working professionals');
      lines.push('• Mentors cover foundational concepts before moving to real-time projects');
      lines.push('Share your background below and an advisor will recommend the right starting track.');
    } else if (intents.recordings) {
      lines.push(`With **${course.title}**, you never have to worry about missing a session:`);
      lines.push('• Every live class is recorded and uploaded to your learner portal');
      lines.push('• You can revise recordings anytime and clarify doubts in the next live session');
    } else if (intents.format) {
      lines.push(`Training formats for **${course.title}**:`);
      lines.push(`• **Live Instructor-Led**${livePrice ? ` (${livePrice})` : ''}: Interactive live classes, Q&A, and mentor-guided projects`);
      lines.push(`• **Self-Paced**${selfPacedPrice ? ` (${selfPacedPrice})` : ''}: Learn on your own schedule with recorded sessions and project support`);
    } else if (intents.career) {
      lines.push(`With **${course.title}**, you get:`);
      lines.push('• Industry-recognized completion certificate');
      lines.push('• 100% Job Assistance (resume review, mock interviews & placement guidance)');
      lines.push('• Hands-on real-time project scenarios with experienced mentors');
    } else if (intents.counselor) {
      lines.push(
        `I can connect you with an Academic Advisor for **${course.title}** for a free live demo and customized roadmap.`
      );
      lines.push('Leave your phone number and email below—or call us anytime at +91 955 010 2466.');
    } else {
      const desc = stripHtml(course.subtitle || course.description).slice(0, 220);
      lines.push(`**${course.title}** is an expert-led program${course.duration ? ` (${course.duration})` : ''}.`);
      if (desc) lines.push(desc + (desc.length >= 220 ? '...' : ''));
      if (selfPacedPrice) {
        lines.push(`Self-paced starts at ${selfPacedPrice}.`);
      }
      if (matchingCourses.length > 1 && hasKeywordMatch) {
        const others = matchingCourses.slice(1, 3).map((c) => `**${c.title}**`).join(', ');
        lines.push(`Related programs: ${others}.`);
      }
      lines.push('What would you like to check next—fees, batch dates, syllabus, or a free demo?');
    }
  } else if (intents.corporate) {
    lines.push('We offer **Corporate & Team Training** customized to your tech stack, team skill level, and schedule.');
    lines.push('• Custom curriculum & hands-on enterprise labs');
    lines.push('• Dedicated instructor & flexible global timezones');
    lines.push('Share your contact info below and our enterprise training team will send a tailored proposal.');
    quickReplies = ['Explore Top Courses', 'Upcoming Cohort', 'Talk to a Advisor'];
  } else if (intents.batches) {
    if (batchLines.length) {
      lines.push(activeTopic ? `Upcoming batches related to **${activeTopic}**:` : 'Here are some of our upcoming live batches:');
      batchLines.forEach((b) => lines.push(`• ${b}`));
    } else {
      lines.push(
        activeTopic
          ? `We start new weekday and weekend live batches for **${activeTopic}** every week!`
          : 'We start new weekday and weekend live batches every week across flexible global timezones (IST, EST, PST, GMT).'
      );
      lines.push('• Weekday fast-track & weekend working-professional slots available');
      lines.push('• Free live demo session before enrollment');
    }
    lines.push('Share your preferred timing below and our coordinator will send the exact upcoming schedule.');
  } else if (intents.fees || intents.liveFees) {
    lines.push(
      intents.liveFees
        ? 'Share the course name and I will send the live class offer price.'
        : 'Share the course name and I will send today\'s self-paced offer: actual and discounted price.'
    );
  } else if (intents.syllabus) {
    lines.push(
      activeTopic
        ? `Our **${activeTopic}** curriculum is built around industry projects, hands-on labs, and certification preparation.`
        : 'Every OnlineITGuru program includes step-by-step modules, real-time projects, and interview preparation.'
    );
    lines.push('Enter your email & phone below to get the detailed syllabus PDF.');
  } else if (intents.prerequisites) {
    lines.push('Most OnlineITGuru courses start from the fundamentals, so beginners and career switchers are welcome.');
    lines.push('Tell me which technology you are targeting and I can share the recommended learning path.');
  } else if (intents.recordings) {
    lines.push('All live instructor-led sessions are recorded and shared on your learner portal so you can catch up anytime.');
  } else if (intents.format) {
    lines.push('We offer two flexible learning modes: **Live Instructor-Led** (interactive classes with mentors) and **Self-Paced** (learn anytime with recorded lessons and project support).');
  } else if (intents.career) {
    lines.push('Every program includes **100% Job Assistance**:');
    lines.push('• Resume & LinkedIn profile review');
    lines.push('• Mock technical interviews with industry mentors');
    lines.push('• Real-time capstone projects & placement guidance');
  } else if (intents.counselor) {
    lines.push('Our Academic Advisors are available 24x7 to help you pick the right course, batch timing, and fee plan.');
    lines.push('Drop your phone number and email below for an instant callback, or call +91 955 010 2466.');
  } else if (topicFromMessage) {
    if (hasKeywordMatch && matchingCourses.length) {
      lines.push(`Here are matching **${topicFromMessage}** programs at OnlineITGuru:`);
      matchingCourses.slice(0, 3).forEach((c) => {
        const p = formatPrice(c.price || c.live_price);
        lines.push(`• **${c.title}**${c.duration ? ` (${c.duration})` : ''}${p ? ` — from ${p}` : ''}`);
      });
    } else {
      lines.push(`We don't see an exact catalog title for **${topicFromMessage}** right now, but our Academic Advisors can share our closest matching or upcoming customized training options.`);
      if (featuredCourses.length) {
        lines.push('Popular programs learners explore:');
        featuredCourses.slice(0, 3).forEach((c) => {
          const p = formatPrice(c.price || c.live_price);
          lines.push(`• **${c.title}**${p ? ` — from ${p}` : ''}`);
        });
      }
    }
    lines.push('Share your phone/email below and an advisor will guide you to the right program.');
    quickReplies = ['Fees & Discounts', 'Upcoming Cohort', 'Book a Free Demo', 'Talk to a Advisor'];
  } else if (intents.explore) {
    const contextPrefix = resourceTitle
      ? `Since you are reading **${resourceTitle}**, here are related programs from OnlineITGuru:`
      : 'Here are popular career-focused tracks at OnlineITGuru:';
    lines.push(contextPrefix);

    const listToShow = matchingCourses.length ? matchingCourses : featuredCourses;
    if (listToShow.length) {
      listToShow.slice(0, 3).forEach((c) => {
        const p = formatPrice(c.price || c.live_price);
        lines.push(`• **${c.title}**${c.duration ? ` (${c.duration})` : ''}${p ? ` — from ${p}` : ''}`);
      });
    } else {
      lines.push('• **Cloud & DevOps** (AWS, Azure, Kubernetes, Terraform)');
      lines.push('• **AI, Data Science & Cyber Security** (GenAI, Python, Ethical Hacking)');
      lines.push('• **Enterprise & Full Stack** (Salesforce, SAP, Java/MERN, QA Testing)');
    }
    lines.push('Type any skill name (for example: *Agentic AI*, *AWS*, or *Data Science*) to get details!');
  } else {
    lines.push(
      isGreeting
        ? 'Hello! Welcome to **OnlineITGuru**. Tell me which skill or course you want to explore (e.g., *Agentic AI*, *AWS*, *DevOps*, *Data Science*), or choose an option below.'
        : 'I can help you with **course details, fees, upcoming batch dates, syllabus PDFs, and free demo sessions**. Which technology or course are you interested in?'
    );
  }

  const detectedCourseObj = course
    ? { title: course.title, slug: course.slug, livePrice: course.live_price }
    : hasKeywordMatch && matchingCourses[0]
      ? {
          title: matchingCourses[0].title,
          slug: matchingCourses[0].slug,
          livePrice: matchingCourses[0].live_price
        }
      : topicFromMessage
        ? { title: topicFromMessage }
        : null;

  return {
    reply: lines.join('\n'),
    quickReplies,
    askForLead: leadDecision.askForLead,
    leadPromptTitle: leadDecision.leadPromptTitle,
    detectedCourse: detectedCourseObj,
    mode: 'rule_based'
  };
}

function buildSystemPrompt(context, leadDecision, intents, message = '') {
  const {
    course,
    sections,
    batches,
    matchingCourses,
    featuredCourses,
    categories,
    hasKeywordMatch,
    globalOffer,
    keyword,
    resourceTitle,
    resourceType
  } = context;

  const contextLines = [
    'You are the OnlineITGuru Learning Consultant inside a live website chat widget.',
    'Goal: Give specific, helpful, conversational answers directly addressing the user\'s exact question using ONLY the verified facts provided below, and convert interested visitors into leads.',
    'Brand facts: OnlineITGuru provides expert-led live online & self-paced IT training, recorded sessions on the learner portal, real-time projects, certification guidance, 100% job assistance, corporate training, and 24x7 advisor support (+91 955 010 2466, training@onlineitguru.com).',
    'Rules:',
    '- Reply in 1-2 short lines. Be exact and precise. No paragraphs, no fluff.',
    '- Do NOT fabricate prices, dates, or module names not in the context.',
    '- NEVER recommend an unrelated course as a match for what the user asked. If no exact match exists, say so in one line and offer an advisor.',
    '- FEE RULE: If the user asks about money/fees/price/cost, quote ONLY the Self-Paced price first using exactly: "Today\'s offer — Actual ₹X, Discounted ₹Y". If there is no discount, use "Today\'s offer — Actual ₹X". Do NOT mention Live price unless the user explicitly asks for live / instructor-led / live class fees.',
    '- If the user asks for live fees, reply exactly: "Today\'s offer (Live) — Actual ₹X, Discounted ₹Y".',
    '- After answering, invite the visitor to share name, phone, and email.',
    `- Set "askForLead" to ${leadDecision.askForLead ? 'true' : 'false'} (set true for fees, syllabus, demo, callback, or follow-up questions).`,
    '- Provide 3 or 4 short, relevant "quickReplies" (2-4 words each).',
    '- Respond ONLY as valid JSON: {"reply": string, "quickReplies": string[], "askForLead": boolean, "leadPromptTitle": string | null}.'
  ];

  if (intents?.liveFees) {
    contextLines.push('- The user asked for LIVE fees. You may quote the live offer price.');
  } else if (intents?.fees) {
    contextLines.push('- The user asked about fees. Quote self-paced only. Do not mention live price.');
  }

  if (isCoursePagePath(context.pagePath, course?.slug || context.courseSlug)) {
    if (isCourseModeChip(message)) {
      contextLines.push(
        '- This chat is on a course page after a Self-paced / Live instructor led chip. Set "quickReplies" to exactly ["Self-paced", "Live instructor led", "Talk to a Advisor"].'
      );
    } else {
      contextLines.push(
        '- This chat is on a course page. Set "quickReplies" to exactly ["Self-paced", "Live instructor led"].'
      );
    }
    contextLines.push(
      '- If the visitor says Self-paced, quote the self-paced offer. If the visitor says Live instructor led, quote the live offer.'
    );
  }

  if (course) {
    const sectionDetails = extractSectionDetails(sections, 1800);
    contextLines.push('\nACTIVE COURSE DATA (verified from DB):');
    contextLines.push(`Title: ${course.title}`);
    if (cleanField(course.category_title)) contextLines.push(`Category: ${cleanField(course.category_title)}`);
    if (formatDuration(course.duration)) contextLines.push(`Duration: ${formatDuration(course.duration)}`);
    if (cleanField(course.training_format)) contextLines.push(`Format: ${cleanField(course.training_format)}`);
    if (cleanField(course.live_projects)) contextLines.push(`Live Projects: ${cleanField(course.live_projects)}`);
    if (cleanField(course.assignments)) contextLines.push(`Assignments: ${cleanField(course.assignments)}`);
    if (course.rating) contextLines.push(`Rating: ${course.rating}`);
    if (course.total_learners) contextLines.push(`Total Learners: ${course.total_learners}`);
    const offer = course._activeOffer || globalOffer || null;
    const selfCalc = computeOfferPrice(course.price, offer?.price);
    const liveCalc = computeOfferPrice(course.live_price, offer?.live_price);
    if (selfCalc) {
      contextLines.push(`Self-Paced Actual Price: ₹${selfCalc.original.toLocaleString('en-IN')}`);
      if (selfCalc.discounted) {
        contextLines.push(`Self-Paced Discounted Price: ₹${selfCalc.discounted.toLocaleString('en-IN')}`);
      }
    }
    if (intents?.liveFees && liveCalc) {
      contextLines.push(`Live Actual Price: ₹${liveCalc.original.toLocaleString('en-IN')}`);
      if (liveCalc.discounted) {
        contextLines.push(`Live Discounted Price: ₹${liveCalc.discounted.toLocaleString('en-IN')}`);
      }
    }
    const desc = stripHtml(course.subtitle || course.description).slice(0, 220);
    if (desc) contextLines.push(`Summary: ${desc}`);
    const syllabusText = stripHtml(course.syllabus).slice(0, 280);
    if (syllabusText) contextLines.push(`Syllabus Highlights: ${syllabusText}`);
    if (sectionDetails.length) {
      contextLines.push(`Course Sections / FAQs / Modules:\n${sectionDetails.map((d) => `- ${d}`).join('\n')}`);
    }
  }

  if (hasKeywordMatch && matchingCourses.length) {
    contextLines.push(`\nCATALOG MATCHES FOR "${keyword}":`);
    matchingCourses.slice(0, 4).forEach((c) => {
      contextLines.push(
        `- ${c.title} (slug: ${c.slug}, duration: ${c.duration || 'N/A'}, selfPacedPrice: ${formatPrice(c.price) || 'Ask advisor'})`
      );
    });
  } else if (keyword && !course) {
    contextLines.push(`\nSEARCH NOTE: No exact course title matched "${keyword}" in the catalog. Be honest about this and do not pretend unrelated featured courses match "${keyword}".`);
  }

  if (!course && featuredCourses.length) {
    contextLines.push('\nPOPULAR / FEATURED COURSES (general catalog, NOT necessarily matching the user\'s keyword):');
    featuredCourses.slice(0, 4).forEach((c) => {
      contextLines.push(
        `- ${c.title} (duration: ${c.duration || 'N/A'}, selfPacedPrice: ${formatPrice(c.price) || 'Ask advisor'})`
      );
    });
  }

  if (categories.length) {
    const catTitles = categories.map((c) => c.title).filter(Boolean).slice(0, 20);
    if (catTitles.length) {
      contextLines.push(`\nAVAILABLE TRAINING CATEGORIES: ${catTitles.join(', ')}`);
    }
  }

  if (resourceTitle) {
    contextLines.push(`\nCURRENT PAGE RESOURCE: [${resourceType || 'resource'}] ${resourceTitle}`);
  }

  const batchLines = formatBatchSummary(batches);
  if (batchLines.length) {
    contextLines.push(`\nUPCOMING BATCHES:\n${batchLines.map((b) => `- ${b}`).join('\n')}`);
  }

  if (globalOffer?.message) {
    contextLines.push(`\nACTIVE GLOBAL OFFER: ${stripHtml(globalOffer.message)}`);
  }

  return contextLines.join('\n');
}

function parseJsonResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return JSON.parse(cleaned);
}

function normalizeLlmJson(parsed, context, leadDecision) {
  if (!parsed || typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
    return null;
  }

  const { course, matchingCourses, hasKeywordMatch } = context;

  const quickReplies = Array.isArray(parsed.quickReplies)
    ? parsed.quickReplies
        .filter((item) => typeof item === 'string' && item.trim())
        .map((item) => item.trim().slice(0, 40))
        .slice(0, 4)
    : buildCourseQuickReplies(course);

  const askForLead = Boolean(parsed.askForLead || leadDecision.askForLead);
  const leadPromptTitle =
    typeof parsed.leadPromptTitle === 'string' && parsed.leadPromptTitle.trim()
      ? parsed.leadPromptTitle.trim().slice(0, 80)
      : leadDecision.leadPromptTitle;

  return {
    reply: parsed.reply.trim().split('\n').slice(0, 3).join('\n').slice(0, 280),
    quickReplies: quickReplies.length ? quickReplies : buildCourseQuickReplies(course),
    askForLead,
    leadPromptTitle: askForLead ? leadPromptTitle || 'Request a free advisor callback' : null,
    detectedCourse: course
      ? { title: course.title, slug: course.slug, livePrice: course.live_price }
      : hasKeywordMatch && matchingCourses[0]
        ? {
            title: matchingCourses[0].title,
            slug: matchingCourses[0].slug,
            livePrice: matchingCourses[0].live_price
          }
        : null
  };
}

async function callGeminiModel({ model, systemPrompt, history, message }) {
  const cleanModel = String(model || '').replace(/^models\//i, '').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel
  )}:generateContent`;

  const contents = [
    ...(history || []).slice(-8).map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 450,
        responseMimeType: 'application/json'
      }
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const err = new Error(
      `Gemini API (${cleanModel}) responded with status ${response.status}${errText ? `: ${errText.slice(0, 300)}` : ''}`
    );
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  return parseJsonResponse(rawText);
}

async function callGemini({ systemPrompt, history, message }) {
  const configuredModel = String(env.GEMINI_MODEL || '').replace(/^models\//i, '').trim();
  const candidateModels = [
    configuredModel,
    ...GEMINI_FALLBACK_MODELS.filter((m) => m !== configuredModel)
  ].filter(Boolean);

  let lastError = null;
  for (const model of candidateModels) {
    try {
      return await callGeminiModel({ model, systemPrompt, history, message });
    } catch (err) {
      lastError = err;
      // Only retry alternate models when the model name itself returned 404 NOT_FOUND
      if (err?.status === 404) {
        logger.warn({ model, err: err.message }, 'Gemini model returned 404, trying fallback model');
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Gemini API call failed for all candidate models');
}

async function callOpenAi({ systemPrompt, history, message }) {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...(history || []).slice(-8).map((item) => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: item.content
    })),
    { role: 'user', content: message }
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      messages,
      temperature: 0.4,
      max_tokens: 450,
      response_format: { type: 'json_object' }
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `OpenAI API responded with status ${response.status}${errText ? `: ${errText.slice(0, 300)}` : ''}`
    );
  }

  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) return null;

  return parseJsonResponse(rawText);
}

function buildCacheKey(context, message) {
  const courseKey = context.course?.slug || 'general';
  const normalizedMsg = String(message || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  return `${courseKey}::${normalizedMsg}`;
}

function getCachedResponse(cacheKey) {
  const entry = responseCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    responseCache.delete(cacheKey);
    return null;
  }
  return entry.value;
}

function setCachedResponse(cacheKey, value) {
  const now = Date.now();
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    for (const [k, v] of responseCache.entries()) {
      if (v.expiresAt <= now) responseCache.delete(k);
    }
    if (responseCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = responseCache.keys().next().value;
      if (oldestKey) responseCache.delete(oldestKey);
    }
  }
  responseCache.set(cacheKey, {
    value,
    expiresAt: now + env.CHAT_CACHE_TTL_MS
  });
}

async function openChatSession(payload) {
  // Keep opening as a normal Learning Consultant chat. Human assignment happens after
  // the visitor's first message so the live counsellor reveal feels natural.
  const session = await chatRepository.openOrTouchSession({
    visitorSessionId: payload.sessionId,
    pagePath: payload.pagePath,
    courseSlug: payload.courseSlug,
    courseTitle: payload.courseTitle,
    visitorName: payload.visitorName,
    visitorEmail: payload.visitorEmail,
    visitorPhone: payload.visitorPhone
  });

  const messages = await chatRepository.listMessages(session.id, 0, 100);
  return { session, messages };
}

async function getVisitorChatMessages(visitorSessionId, afterId = 0) {
  await chatRepository.processIdleSessions().catch(() => {});
  const session = await chatRepository.findActiveByVisitorSessionId(visitorSessionId);
  if (!session) {
    return { session: null, messages: [] };
  }
  const messages = await chatRepository.listMessages(session.id, afterId, 100);
  return { session, messages };
}

async function chatWithAdvisor(payload, clientKey) {
  checkRateLimit(clientKey);

  // Ensure live chat session exists & record visitor's message for staff inbox
  let chatSession = null;
  let visitorMessageId = null;

  if (payload.sessionId) {
    chatSession = await safeQuery(
      chatRepository.openOrTouchSession({
        visitorSessionId: payload.sessionId,
        pagePath: payload.pagePath,
        courseSlug: payload.courseSlug,
        courseTitle: payload.courseTitle,
        visitorName: payload.visitorName,
        visitorEmail: payload.visitorEmail,
        visitorPhone: payload.visitorPhone
      }),
      null,
      'openOrTouchSession'
    );

    if (chatSession) {
      const savedVisitorMsg = await safeQuery(
        chatRepository.addMessage({
          sessionId: chatSession.id,
          senderType: 'visitor',
          senderName: chatSession.visitorName || payload.visitorName || 'Visitor',
          content: payload.message,
          incrementAdminUnread: true
        }),
        null,
        'addVisitorChatMessage'
      );
      visitorMessageId = savedVisitorMsg?.id || null;
    }
  }

  // Global presence: if counsellors are available, auto-assign on the visitor's first/any message
  if (
    chatSession &&
    chatSession.status !== 'human_active' &&
    chatSession.status !== 'closed'
  ) {
    const assigned = await safeQuery(
      chatRepository.autoAssignAvailableAgent(chatSession.id),
      chatSession,
      'autoAssignAvailableAgent'
    );
    if (assigned) {
      chatSession = assigned;
    }
  }

  // If a human counselor has taken over this chat, pause AI completely
  // Still detect if visitor mentioned a course so admin inbox can show quick reference
  if (chatSession && chatSession.status === 'human_active') {
    const extractedKw = extractSearchKeyword(payload.message);
    const mentioned = extractedKw
      ? await safeQuery(
          chatRepository.lookupCoursesForChat({ search: extractedKw, limit: 1 }),
          [],
          'detectCourseDuringHumanChat'
        )
      : [];
    const detected = mentioned[0]
      ? { title: mentioned[0].title, slug: mentioned[0].slug }
      : chatSession.courseTitle
        ? { title: chatSession.courseTitle, slug: chatSession.courseSlug }
        : null;
    if (mentioned[0]) {
      await safeQuery(
        chatRepository.updateSessionCourse(chatSession.id, {
          courseSlug: mentioned[0].slug,
          courseTitle: mentioned[0].title
        }),
        null,
        'updateSessionCourseHuman'
      );
    }
    return {
      reply: null,
      quickReplies: [],
      askForLead: false,
      leadPromptTitle: null,
      detectedCourse: detected,
      mode: 'human_active',
      sessionStatus: 'human_active',
      assignedAdminName: chatSession.assignedAdminName || 'Advisor',
      assignedAdminAvatar: chatSession.assignedAdminAvatar || null,
      visitorMessageId,
      assistantMessageId: null
    };
  }

  const context = await loadGroundedContext({
    courseSlug: payload.courseSlug,
    courseTitle: payload.courseTitle,
    resourceTitle: payload.resourceTitle,
    resourceType: payload.resourceType,
    message: payload.message
  });

  context.pagePath = payload.pagePath;
  context.courseSlug = payload.courseSlug || context.course?.slug;
  const intents = applyCourseModeChipIntents(payload.message, detectIntents(payload.message));

  // If visitor explicitly asks to talk to an advisor
  if (intents.counselor && chatSession) {
    const assigned = await safeQuery(
      chatRepository.autoAssignAvailableAgent(chatSession.id),
      null,
      'autoAssignOnCounselorRequest'
    );
    if (assigned && assigned.status === 'human_active') {
      return {
        reply: null,
        quickReplies: [],
        askForLead: false,
        leadPromptTitle: null,
        detectedCourse: context.course
          ? { title: context.course.title, slug: context.course.slug, livePrice: context.course.live_price }
          : null,
        mode: 'human_active',
        sessionStatus: 'human_active',
        assignedAdminName: assigned.assignedAdminName || 'Advisor',
        assignedAdminAvatar: assigned.assignedAdminAvatar || null,
        visitorMessageId,
        assistantMessageId: null
      };
    }

    await safeQuery(
      chatRepository.markWaitingForAgent(chatSession.id),
      null,
      'markWaitingForAgent'
    );
    const connectingReply =
      'Connecting you to an academic advisor now… Please stay on this chat.';
    const savedMsg = await safeQuery(
      chatRepository.addMessage({
        sessionId: chatSession.id,
        senderType: 'system',
        senderName: 'System',
        content: connectingReply,
        incrementAdminUnread: false
      }),
      null,
      'addConnectingSystemMessage'
    );
    return {
      reply: connectingReply,
      quickReplies: ['Explore Top Courses', 'Upcoming Cohort'],
      askForLead: false,
      leadPromptTitle: null,
      detectedCourse: context.course
        ? { title: context.course.title, slug: context.course.slug, livePrice: context.course.live_price }
        : null,
      mode: 'waiting_for_agent',
      sessionStatus: 'waiting_for_agent',
      assignedAdminName: null,
      visitorMessageId,
      assistantMessageId: savedMsg?.id || null
    };
  }

  const leadDecision = shouldAskForLead({
    intents,
    history: payload.history,
    message: payload.message
  });

  const normalizedMessage = String(payload.message || '').trim().toLowerCase();
  const priorUserTurns = (payload.history || []).filter((item) => item.role === 'user').length;

  const finalizeResponse = async (result) => {
    let assistantMessageId = null;
    if (chatSession && result?.detectedCourse?.title) {
      await safeQuery(
        chatRepository.updateSessionCourse(chatSession.id, {
          courseSlug: result.detectedCourse.slug || null,
          courseTitle: result.detectedCourse.title
        }),
        null,
        'updateSessionCourseAi'
      );
    }
    if (chatSession && result?.reply) {
      const savedAi = await safeQuery(
        chatRepository.addMessage({
          sessionId: chatSession.id,
          senderType: 'ai',
          senderName: 'Learning Consultant',
          content: result.reply,
          incrementAdminUnread: false
        }),
        null,
        'addAiChatMessage'
      );
      assistantMessageId = savedAi?.id || null;
    }
    const onCoursePage = isCoursePagePath(
      payload.pagePath,
      payload.courseSlug || context.course?.slug
    );
    const isHuman = (chatSession?.status || 'ai_active') === 'human_active';
    let nextQuickReplies = result.quickReplies;
    if (onCoursePage && !isHuman) {
      nextQuickReplies = isCourseModeChip(payload.message)
        ? COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES
        : COURSE_PAGE_MODE_QUICK_REPLIES;
    }

    return {
      ...result,
      quickReplies: nextQuickReplies,
      sessionStatus: chatSession?.status || 'ai_active',
      assignedAdminName: chatSession?.assignedAdminName || null,
      assignedAdminAvatar: chatSession?.assignedAdminAvatar || null,
      visitorMessageId,
      assistantMessageId
    };
  };

  // 1. Cap AI turns per session to protect daily quota & hand off to a human counselor
  if (priorUserTurns >= env.CHAT_MAX_AI_TURNS_PER_SESSION) {
    const topicLabel = context.course?.title || context.contextCourseTitle;
    return finalizeResponse({
      reply: topicLabel
        ? `I'd love to get you the most accurate, personalized details for **${topicLabel}**. Share your phone/email below and our Academic Advisor will call you right away—or call us at **+91 955 010 2466**.`
        : 'Our Academic Advisor can give you a personalized roadmap, exact batch timings, and the best current offer. Share your phone/email below or call **+91 955 010 2466**.',
      quickReplies: buildCourseQuickReplies(context.course),
      askForLead: true,
      leadPromptTitle: 'Connect with a course advisor',
      detectedCourse: context.course
        ? { title: context.course.title, slug: context.course.slug, livePrice: context.course.live_price }
        : null,
      mode: 'handoff'
    });
  }

  // 2. Fast-path greetings & standard quick-reply chips directly from DB (0 LLM calls)
  if (GREETING_WORDS.has(normalizedMessage) || FAST_PATH_MESSAGES.has(normalizedMessage)) {
    return finalizeResponse(
      buildRuleBasedAdvisorResponse({
        message: payload.message,
        history: payload.history,
        context,
        intents,
        leadDecision
      })
    );
  }

  // 3. Check in-memory cache for standalone/first-turn questions
  const isCacheable = priorUserTurns <= 1;
  const cacheKey = isCacheable ? buildCacheKey(context, payload.message) : null;
  if (cacheKey) {
    const cached = getCachedResponse(cacheKey);
    if (cached) {
      return finalizeResponse({
        ...cached,
        askForLead: Boolean(cached.askForLead || leadDecision.askForLead),
        leadPromptTitle: cached.leadPromptTitle || leadDecision.leadPromptTitle,
        mode: `${cached.mode}_cached`
      });
    }
  }

  const systemPrompt =
    env.GEMINI_API_KEY || env.OPENAI_API_KEY
      ? buildSystemPrompt(context, leadDecision, intents, payload.message)
      : null;

  // 4. Primary LLM (Gemini) -> Backup LLM (OpenAI) -> DB-grounded rule-based fallback
  if (env.GEMINI_API_KEY && systemPrompt) {
    try {
      const parsed = await callGemini({
        systemPrompt,
        history: payload.history,
        message: payload.message
      });
      const normalized = normalizeLlmJson(parsed, context, leadDecision);
      if (normalized) {
        const result = { ...normalized, mode: 'gemini' };
        if (cacheKey) setCachedResponse(cacheKey, result);
        return finalizeResponse(result);
      }
    } catch (err) {
      logger.warn({ err }, 'Gemini chat call failed, trying fallback provider');
    }
  }

  if (env.OPENAI_API_KEY && systemPrompt) {
    try {
      const parsed = await callOpenAi({
        systemPrompt,
        history: payload.history,
        message: payload.message
      });
      const normalized = normalizeLlmJson(parsed, context, leadDecision);
      if (normalized) {
        const result = { ...normalized, mode: 'openai' };
        if (cacheKey) setCachedResponse(cacheKey, result);
        return finalizeResponse(result);
      }
    } catch (err) {
      logger.warn({ err }, 'OpenAI chat call failed, falling back to DB-grounded responder');
    }
  }

  return finalizeResponse(
    buildRuleBasedAdvisorResponse({
      message: payload.message,
      history: payload.history,
      context,
      intents,
      leadDecision
    })
  );
}

async function listAdvisorAvatars() {
  const [advisors, agents] = await Promise.all([
    chatRepository.listAdvisorAvatars(3),
    chatRepository.listAvailableAgents()
  ]);
  return {
    advisors,
    aiEnabled: !agents.length
  };
}

module.exports = {
  chatWithAdvisor,
  openChatSession,
  getVisitorChatMessages,
  listAdvisorAvatars
};
