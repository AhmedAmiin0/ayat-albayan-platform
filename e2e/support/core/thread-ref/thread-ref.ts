import { createHmac } from 'node:crypto';

/** = TEACHER_THREAD_REF_SECRET in playwright.config.ts (the API's env under e2e). */
const E2E_THREAD_REF_SECRET = 'e2e-thread-ref-secret-0123456789abcdef';

/** A teacher's handle on a chat, as the API computes it (docs/71 Part 2): HMAC of the E.164. */
export const threadRefOf = (phone: string): string =>
  `t_${createHmac('sha256', E2E_THREAD_REF_SECRET).update(phone).digest('base64url')}`;

/** The teacher's chat page for this family's phone. */
export const teacherChatPath = (phone: string): string => `/teacher/chats/${threadRefOf(phone)}`;
