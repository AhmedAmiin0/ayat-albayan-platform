import { z } from 'zod';

const INVALID_LINK_REASONS = [
  'gone',
  'wrongAccount',
  'notOpened',
  'lessonNotOpened',
  'meetingNotOpened',
] as const;
export const invalidLinkReasonSchema = z.enum(INVALID_LINK_REASONS);
export type InvalidLinkReason = z.infer<typeof invalidLinkReasonSchema>;
