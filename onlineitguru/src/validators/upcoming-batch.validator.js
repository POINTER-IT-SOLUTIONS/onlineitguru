const { z } = require('zod');

const batchIdParamSchema = z.object({
  id: z.string().trim().min(1).max(255)
});

const activeQueryValue = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

const batchListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  courseId: z.string().trim().min(1).max(255).optional(),
  isActive: activeQueryValue.optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const publicBatchListQuerySchema = batchListQuerySchema.omit({ isActive: true });

const createBatchSchema = z.object({
  courseId: z.string().trim().min(1).max(255).nullable().optional(),
  name: z.string().trim().min(1).max(255),
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  timing: z.string().trim().max(255).nullable().optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional()
});

const updateBatchSchema = createBatchSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field is required'
});

module.exports = {
  batchIdParamSchema,
  batchListQuerySchema,
  publicBatchListQuerySchema,
  createBatchSchema,
  updateBatchSchema
};
