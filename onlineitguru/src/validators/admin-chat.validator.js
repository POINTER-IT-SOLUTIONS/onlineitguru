const { z } = require('zod');

const chatIdParamSchema = z.object({
  id: z.string().trim().min(1).max(60)
});

const adminChatListQuerySchema = z.object({
  status: z.enum(['all', 'open', 'ai_active', 'waiting_for_agent', 'human_active', 'closed']).optional().default('open'),
  search: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().positive().max(100).default(40),
  offset: z.coerce.number().int().min(0).default(0)
});

const adminChatMessagesQuerySchema = z.object({
  after: z.coerce.number().int().min(0).optional().default(0)
});

const adminChatReplySchema = z.object({
  content: z.string().trim().min(1).max(4000)
});

module.exports = {
  chatIdParamSchema,
  adminChatListQuerySchema,
  adminChatMessagesQuerySchema,
  adminChatReplySchema
};
