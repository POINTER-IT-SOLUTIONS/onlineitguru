const { z } = require('zod');

const initiateIciciPaymentSchema = z.object({
  courseId: z.string().trim().min(1).max(255),
  priceType: z.enum(['self_paced', 'live_online']).default('self_paced'),
  name: z.string().trim().min(2).max(120),
  firstName: z.string().trim().min(1).max(255).optional(),
  lastName: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(6).max(20).optional(),
  amount: z.number().positive().optional(),
  state: z.string().trim().optional(),
  gstNumber: z.string().trim().optional(),
  promoCode: z.string().trim().optional(),
  courseTitle: z.string().trim().optional()
});

const paymentIdParamSchema = z.object({
  id: z.string().uuid()
});

const merchantTxnNoParamSchema = z.object({
  merchantTxnNo: z.string().trim().min(1).max(20).regex(/^[a-zA-Z0-9]+$/)
});

const completePaidUserProfileSchema = z.object({
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  name: z.string().trim().min(2).max(120).optional(),
  firstName: z.string().trim().min(1).max(255).optional(),
  lastName: z.string().trim().min(1).max(255).optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  password: z.string().min(8).max(72)
});

module.exports = {
  initiateIciciPaymentSchema,
  paymentIdParamSchema,
  merchantTxnNoParamSchema,
  completePaidUserProfileSchema
};
