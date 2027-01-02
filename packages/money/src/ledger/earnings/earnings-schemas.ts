import { z } from 'zod';
import { PAYMENT_METHODS } from '@ab/catalog';
import { clientRequestId, listSortShape, optionalText, pageQuery } from '@ab/core';
import { EARNING_STATUSES } from './earnings';
import { EARNING_SORT_KEYS, TEACHER_PAYMENT_SORT_KEYS } from '../list-sorts';
import { moneyAmount, pastInstant, RECEIPT_MAX_BYTES, RECEIPT_MIMES } from '../schemas';

/**
 * POST /teacher-earnings/:teacherId/payments. `earningIds` = the ticked sessions (omitted → every
 * session with something outstanding); the amount is spread oldest first, and may be less than
 * their total (a partial payment) but never more.
 */
export const teacherPaymentCreateSchema = z.object({
  amount: moneyAmount,
  method: z.enum(PAYMENT_METHODS),
  paidAt: pastInstant,
  earningIds: z.array(z.uuid()).min(1).max(500).optional(),
  receiptPath: z.string().min(1).nullish(),
  note: optionalText,
  /** Once per pay dialog, re-sent on every retry (rule 8). */
  clientRequestId,
  /**
   * The form knew of no try with this id, so what is sent may be another payment: its receipt is
   * then kept off the booked one. Left out by older apps.
   */
  inDoubt: z.boolean().optional(),
});

export const teacherReceiptUploadSchema = z.object({
  mime: z.enum(RECEIPT_MIMES, { message: 'receipt_type' }),
  size: z.int().min(1).max(RECEIPT_MAX_BYTES, { message: 'receipt_too_large' }),
});

/** GET .../sessions: `unpaid` = earned + partially_paid; `sort`/`dir` (R-NFR-08). */
export const earningsListQuery = z.object({
  status: z.enum([...EARNING_STATUSES, 'unpaid']).optional(),
  ...pageQuery({ size: 25 }),
  ...listSortShape(EARNING_SORT_KEYS),
});

/** GET .../payments: method, voided (`true` = only voided, `false` = only standing), note contains, sort. */
export const teacherPaymentListQuery = z.object({
  method: z.enum(PAYMENT_METHODS).optional(),
  voided: z.enum(['true', 'false']).optional(),
  note: z.string().trim().min(1).max(100).optional(),
  ...pageQuery({ size: 25 }),
  ...listSortShape(TEACHER_PAYMENT_SORT_KEYS),
});

export const teacherResyncSchema = z.object({ teacherId: z.uuid().optional() });

export type TeacherPaymentCreate = z.output<typeof teacherPaymentCreateSchema>;
export type TeacherReceiptUpload = z.output<typeof teacherReceiptUploadSchema>;
export type EarningsListQuery = z.output<typeof earningsListQuery>;
export type TeacherPaymentListQuery = z.output<typeof teacherPaymentListQuery>;
