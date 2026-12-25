import type { UserRole } from '@ab/catalog';
import type { ThreadRefs } from '@/common/infra/crypto/thread-ref';

/** A phone, or a WhatsApp message id, which holds one in base64. */
const NAMES_A_FAMILY = /\+\d{7,15}|wamid\./u;

/** What one login's row and browser push know the event by; the same event reads the same twice. */
export const subjectFor = (role: UserRole | null, subject: string, refs: ThreadRefs): string =>
  role === 'teacher' && NAMES_A_FAMILY.test(subject) ? refs.ref(subject) : subject;
