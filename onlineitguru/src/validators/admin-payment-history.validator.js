const { z } = require('zod');

const paymentHistoryIdParamSchema = z.object({
  id: z.string().trim().min(1).max(255)
});

const paymentHistoryListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  status: z.string().trim().min(1).optional(),
  gateway: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

module.exports = {
  paymentHistoryIdParamSchema,
  paymentHistoryListQuerySchema
};
