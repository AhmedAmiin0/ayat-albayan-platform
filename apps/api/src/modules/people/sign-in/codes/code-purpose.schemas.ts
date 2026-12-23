import { z } from 'zod';

/** report_view: a report page; short_link: a managed link's gate; the rest are sign-in accounts. */
const CODE_PURPOSES = [
  'sign_in',
  'reset_password',
  'set_password',
  'report_view',
  'short_link',
] as const;
export const codePurposeSchema = z.enum(CODE_PURPOSES);
export type CodePurpose = z.infer<typeof codePurposeSchema>;
