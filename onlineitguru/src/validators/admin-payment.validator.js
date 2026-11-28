const { z } = require('zod');

const pendingPaymentIdParamSchema = z.object({
  id: z.string().trim().min(1).max(255)
});

const pendingPaymentListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const createPendingPaymentSchema = z.object({
  courseId: z.string().trim().min(1).max(255),
  userId: z.string().trim().max(255).optional(),
  email: z.string().trim().email().max(255).optional(),
  phone: z.string().trim().max(255).optional(),
  status: z.string().trim().max(255).optional(),
  transactionId: z.string().trim().max(255).optional(),
  paymentData: z.string().trim().max(5000).optional(),
  paymentResponse: z.string().trim().max(10000).optional()
});

const updatePendingPaymentSchema = z
  .object({
    courseId: z.string().trim().min(1).max(255).optional(),
    userId: z.string().trim().max(255).optional(),
    email: z.string().trim().email().max(255).optional(),
    phone: z.string().trim().max(255).optional(),
    status: z.string().trim().max(255).optional(),
    transactionId: z.string().trim().max(255).optional(),
    paymentData: z.string().trim().max(5000).optional(),
    paymentResponse: z.string().trim().max(10000).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

module.exports = {
  pendingPaymentIdParamSchema,
  pendingPaymentListQuerySchema,
  createPendingPaymentSchema,
  updatePendingPaymentSchema
};
