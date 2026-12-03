import { z } from 'zod';
import { nullAsAbsent } from '../../../core/validation/query-schemas';

export const STAFF_REQUEST_STATUS_VALUES = [
  'PENDING',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
] as const;

export const STAFF_REQUEST_PRIORITY_VALUES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export const CreateStaffRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(200, 'Title must not exceed 200 characters')
      .describe('Short summary of the staff request')
      .meta({ example: 'Need escalated refund approval for order #1042' }),
    category: z
      .string()
      .trim()
      .min(2, 'Category must be at least 2 characters')
      .max(80, 'Category must not exceed 80 characters')
      .describe('Request category such as Escalation, Policy, Technical, or Access')
      .meta({ example: 'Escalation' }),
    priority: z
      .enum(STAFF_REQUEST_PRIORITY_VALUES)
      .default('NORMAL')
      .describe('Urgency level of the request')
      .meta({ example: 'HIGH' }),
    content: z
      .string()
      .trim()
      .min(5, 'Request details must be at least 5 characters')
      .max(4000, 'Request details must not exceed 4000 characters')
      .describe('Detailed description of the issue or request for Admin')
      .meta({ example: 'Buyer provided damaged unboxing video; requesting manual override.' }),
  })
  .strict();

export type CreateStaffRequestInput = z.infer<typeof CreateStaffRequestSchema>;

export const ReplyStaffRequestSchema = z
  .object({
    status: z
      .enum(STAFF_REQUEST_STATUS_VALUES)
      .describe('Updated status for the staff request')
      .meta({ example: 'RESOLVED' }),
    adminReply: z
      .string()
      .trim()
      .min(1, 'Reply message cannot be empty')
      .max(4000, 'Reply message must not exceed 4000 characters')
      .describe('Administrator response or resolution notes')
      .meta({ example: 'Approved. Refund has been unlocked for processing.' }),
  })
  .strict();

export type ReplyStaffRequestInput = z.infer<typeof ReplyStaffRequestSchema>;

export const QueryStaffRequestsSchema = z
  .object({
    status: nullAsAbsent(z.enum(STAFF_REQUEST_STATUS_VALUES).describe('Filter by request status')),
    priority: nullAsAbsent(
      z.enum(STAFF_REQUEST_PRIORITY_VALUES).describe('Filter by request priority'),
    ),
    search: nullAsAbsent(
      z.string().trim().describe('Search by title, category, content, or staff name/email'),
    ),
    page: z.coerce.number().int().min(1).default(1).describe('Current page (1-based)'),
    limit: z.coerce.number().int().min(1).max(100).default(10).describe('Records per page'),
  })
  .strict();

export type QueryStaffRequestsInput = z.infer<typeof QueryStaffRequestsSchema>;
