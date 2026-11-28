const { z } = require('zod');

const reviewIdParamSchema = z.object({
  id: z.string().trim().min(1).max(255)
});

const reviewListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const createReviewSchema = z.object({
  courseId: z.string().trim().min(1).max(255),
  userId: z.string().trim().max(255).optional(),
  userName: z.string().trim().min(2).max(255),
  rating: z.coerce.number().min(0).max(5),
  review: z.string().trim().min(1).max(5000),
  status: z.string().trim().max(255).default('approved')
});

const updateReviewSchema = z
  .object({
    courseId: z.string().trim().min(1).max(255).optional(),
    userId: z.string().trim().max(255).optional(),
    userName: z.string().trim().min(2).max(255).optional(),
    rating: z.coerce.number().min(0).max(5).optional(),
    review: z.string().trim().min(1).max(5000).optional(),
    status: z.string().trim().max(255).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

module.exports = {
  reviewIdParamSchema,
  reviewListQuerySchema,
  createReviewSchema,
  updateReviewSchema
};
