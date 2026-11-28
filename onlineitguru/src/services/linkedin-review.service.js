const linkedinReviewRepository = require('../repositories/linkedin-review.repository');
const { env } = require('../config/env');
const AppError = require('../utils/app-error');

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function getListInput(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 12);

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

function mapReview(item) {
  return {
    id: item.id,
    reviewerName: item.reviewer_name,
    reviewerHeadline: item.reviewer_headline,
    reviewerProfileUrl: item.reviewer_profile_url,
    reviewerAvatarUrl: item.reviewer_avatar_url,
    reviewText: item.review_text,
    rating: item.rating,
    reviewUrl: item.review_url,
    postedAt: item.posted_at,
    source: item.source,
    status: item.status,
    isFeatured: Boolean(item.is_featured),
    position: item.position,
    linkedinSourceId: item.linkedin_source_id,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

function getConfiguredAccessToken() {
  return env.LINKEDIN_ACCESS_TOKEN || null;
}

function getLinkedinAuthUrl() {
  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_REDIRECT_URI) {
    throw new AppError(400, 'LinkedIn client ID and redirect URI are required');
  }

  const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', env.LINKEDIN_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.LINKEDIN_REDIRECT_URI);
  url.searchParams.set('state', `onlineitguru-${Date.now()}`);
  url.searchParams.set('scope', env.LINKEDIN_SCOPES);

  return url.toString();
}

function addSeconds(seconds) {
  if (!seconds) {
    return null;
  }

  return new Date(Date.now() + Number(seconds) * 1000);
}

async function exchangeLinkedinCode(code) {
  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_CLIENT_SECRET || !env.LINKEDIN_REDIRECT_URI) {
    throw new AppError(400, 'LinkedIn OAuth env values are required');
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
      redirect_uri: env.LINKEDIN_REDIRECT_URI
    })
  });
  const payload = await response.json();

  if (!response.ok || !payload.access_token) {
    throw new AppError(502, 'Unable to exchange LinkedIn authorization code', payload);
  }

  await linkedinReviewRepository.saveOauthToken({
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    scope: payload.scope,
    expiresAt: addSeconds(payload.expires_in),
    refreshExpiresAt: addSeconds(payload.refresh_token_expires_in)
  });

  return {
    tokenSaved: true,
    expiresIn: payload.expires_in,
    scope: payload.scope
  };
}

async function getLinkedinAccessToken() {
  const configuredToken = getConfiguredAccessToken();

  if (configuredToken) {
    return configuredToken;
  }

  const token = await linkedinReviewRepository.findLatestOauthToken();

  if (!token) {
    throw new AppError(400, 'LinkedIn access token is not configured. Complete OAuth first.');
  }

  if (token.expires_at && new Date(token.expires_at).getTime() <= Date.now()) {
    throw new AppError(400, 'LinkedIn access token has expired. Complete OAuth again.');
  }

  return token.access_token;
}

function extractPostText(post) {
  return (
    post.commentary ||
    post.specificContent?.['com.linkedin.ugc.ShareContent']?.shareCommentary?.text ||
    post.text?.text ||
    ''
  );
}

function getPostUrl(post) {
  if (post.id) {
    return `https://www.linkedin.com/feed/update/${encodeURIComponent(post.id)}`;
  }

  return null;
}

function mapLinkedinPostToReview(post, organizationUrn, position) {
  const reviewText = extractPostText(post).trim();

  if (!reviewText) {
    return null;
  }

  return {
    reviewerName: 'OnlineITGuru on LinkedIn',
    reviewerHeadline: organizationUrn,
    reviewerProfileUrl: organizationUrn ? `https://www.linkedin.com/company/${organizationUrn.split(':').pop()}` : null,
    reviewText,
    reviewUrl: getPostUrl(post),
    postedAt: post.createdAt || post.created?.time ? new Date(post.createdAt || post.created.time) : null,
    source: 'linkedin',
    status: 'active',
    isFeatured: position < 6,
    position,
    linkedinSourceId: post.id || post.urn,
    rawData: JSON.stringify(post)
  };
}

async function syncLinkedinOrganizationPosts(options = {}) {
  const organizationUrn = options.organizationUrn || env.LINKEDIN_ORGANIZATION_URN;

  if (!organizationUrn) {
    throw new AppError(400, 'LINKEDIN_ORGANIZATION_URN is required to sync LinkedIn posts');
  }

  const accessToken = await getLinkedinAccessToken();
  const count = Number(options.count || 20);
  const url = new URL('https://api.linkedin.com/rest/posts');
  url.searchParams.set('q', 'author');
  url.searchParams.set('author', organizationUrn);
  url.searchParams.set('count', String(count));

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'LinkedIn-Version': env.LINKEDIN_API_VERSION,
      'X-Restli-Protocol-Version': '2.0.0'
    }
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new AppError(502, 'Unable to fetch LinkedIn organization posts', payload);
  }

  const elements = payload.elements || [];
  const synced = [];

  for (let index = 0; index < elements.length; index += 1) {
    const mapped = mapLinkedinPostToReview(elements[index], organizationUrn, index);

    if (mapped?.linkedinSourceId) {
      const item = await linkedinReviewRepository.upsertFromLinkedin(mapped);
      synced.push(mapReview(item));
    }
  }

  return {
    syncedCount: synced.length,
    items: synced
  };
}

async function listPublicReviews(query) {
  const { page, limit, offset } = getListInput(query);
  const featured = query.featured === undefined ? undefined : query.featured;
  const [items, total] = await Promise.all([
    linkedinReviewRepository.listPublic({ featured, limit, offset }),
    linkedinReviewRepository.countPublic({ featured })
  ]);

  return {
    items: items.map(mapReview),
    pagination: getPagination(page, limit, total)
  };
}

async function getPublicReviewById(id) {
  const item = await linkedinReviewRepository.findById(id);

  if (!item || item.status !== 'active') {
    throw new AppError(404, 'LinkedIn review not found');
  }

  return mapReview(item);
}

async function listAdminReviews(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    linkedinReviewRepository.listAdmin({
      search: query.search,
      status: query.status,
      limit,
      offset
    }),
    linkedinReviewRepository.countAdmin({
      search: query.search,
      status: query.status
    })
  ]);

  return {
    items: items.map(mapReview),
    pagination: getPagination(page, limit, total)
  };
}

async function getAdminReviewById(id) {
  const item = await linkedinReviewRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'LinkedIn review not found');
  }

  return mapReview(item);
}

async function createReview(payload) {
  const item = await linkedinReviewRepository.create({
    ...payload,
    rawData: payload.rawData ? JSON.stringify(payload.rawData) : null
  });

  return mapReview(item);
}

async function updateReview(id, payload) {
  const item = await linkedinReviewRepository.update(id, {
    ...payload,
    rawData: payload.rawData ? JSON.stringify(payload.rawData) : undefined
  });

  if (!item) {
    throw new AppError(404, 'LinkedIn review not found');
  }

  return mapReview(item);
}

async function deleteReview(id) {
  const deleted = await linkedinReviewRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'LinkedIn review not found');
  }

  return { deleted: true };
}

module.exports = {
  getLinkedinAuthUrl,
  exchangeLinkedinCode,
  syncLinkedinOrganizationPosts,
  listPublicReviews,
  getPublicReviewById,
  listAdminReviews,
  getAdminReviewById,
  createReview,
  updateReview,
  deleteReview
};
