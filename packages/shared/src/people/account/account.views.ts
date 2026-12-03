import { z } from 'zod';

/** The error codes of /me (400 / 409), for the forms' field-level messages. */
export const ACCOUNT_ERRORS = [
  'wrong_password',
  'password_required',
  'password_too_short',
  'password_too_long',
  'password_same',
  'phone_taken',
  'email_taken',
  'invalid_email',
  'avatar_type',
  'avatar_too_large',
  'avatar_path',
  'name_too_short',
  'name_too_long',
] as const;
export const accountErrorSchema = z.enum(ACCOUNT_ERRORS);
export type AccountError = z.infer<typeof accountErrorSchema>;
