import { z } from 'zod';

/** Who cancelled a lesson (CancelRequest.by). A student's cancellation is stored as `excused`. */
export const CANCEL_BY = ['teacher', 'admin', 'student'] as const;
export const cancelBySchema = z.enum(CANCEL_BY);
export type CancelBy = z.infer<typeof cancelBySchema>;

/** Whether a cancelled lesson takes one lesson from the student's package. */
export const CANCEL_CHARGES = ['never', 'when_late', 'always'] as const;
export const cancelChargeSchema = z.enum(CANCEL_CHARGES);
export type CancelCharge = z.infer<typeof cancelChargeSchema>;

/** What a cancellation costs the student's package and earns the teacher. */
export const cancelPolicySchema = z.object({
  chargesPackage: cancelChargeSchema,
  paysTeacher: z.boolean(),
});
export type CancelPolicy = z.infer<typeof cancelPolicySchema>;
