const { z } = require('zod');

const linkedinReviewIdParamSchema = z.object({
  id: z.string().uuid()
});

const publicLinkedinReviewListQuerySchema = z.object({
  featured: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(12)
});

const adminLinkedinReviewListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  status: z.enum(['active', 'draft', 'inactive']).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const createLinkedinReviewSchema = z.object({
  reviewerName: z.string().trim().min(2).max(255),
  reviewerHeadline: z.string().trim().max(255).optional(),
  reviewerProfileUrl: z.string().trim().url().max(500).optional(),
  reviewerAvatarUrl: z.string().trim().url().max(500).optional(),
  reviewText: z.string().trim().min(5).max(10000),
  rating: z.coerce.number().min(1).max(5).optional(),
  reviewUrl: z.string().trim().url().max(500).optional(),
  postedAt: z.coerce.date().optional(),
  source: z.string().trim().max(50).default('linkedin'),
  status: z.enum(['active', 'draft', 'inactive']).default('active'),
  isFeatured: z.coerce.boolean().default(false),
  position: z.coerce.number().int().min(0).default(0),
  rawData: z.record(z.any()).optional()
});

const updateLinkedinReviewSchema = createLinkedinReviewSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field is required'
});

module.exports = {
  linkedinReviewIdParamSchema,
  publicLinkedinReviewListQuerySchema,
  adminLinkedinReviewListQuerySchema,
  createLinkedinReviewSchema,
  updateLinkedinReviewSchema
};
