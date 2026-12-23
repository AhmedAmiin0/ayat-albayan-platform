import { staffTreeSchema } from '@ab/client-core';
import { z } from 'zod';

export const detailsChatWhoSchema = z.enum(['student', 'teacher']);
export type DetailsChatWho = z.infer<typeof detailsChatWhoSchema>;

export const chatSourceSchema = z.enum(['adminStudent', 'adminTeacher', 'salesStudent']);
export type ChatSource = z.infer<typeof chatSourceSchema>;

/**
 * Where a viewer's sheet reads the number from: the admin's own profile reads, sales' student file
 * (docs/16 row 36, never a teacher's number), and nothing on a teacher's sheet.
 */
export const CHAT_SOURCES = z
  .record(staffTreeSchema, z.record(detailsChatWhoSchema, chatSourceSchema.nullable()))
  .readonly()
  .decode({
    admin: { student: 'adminStudent', teacher: 'adminTeacher' },
    sales: { student: 'salesStudent', teacher: null },
    teacher: { student: null, teacher: null },
  });
