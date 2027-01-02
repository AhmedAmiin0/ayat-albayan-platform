import type { FamilyMessage } from '@/modules/finance/stripe/renewals/store/store.types';
import { ago } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

export const PHONE = '+966500000001';

/** What the family wrote on the chat number one hour ago. */
export const wrote = (body: string | null, over: Partial<FamilyMessage> = {}): FamilyMessage => ({
  id: 'm1',
  direction: 'inbound',
  status: 'delivered',
  error_code: null,
  phone_e164: PHONE,
  line: 'chat',
  created_at: ago(1),
  body,
  template_key: null,
  template_params: null,
  dedup_key: null,
  created_by: null,
  sent_by_teacher_id: null,
  lesson_id: null,
  media_mime: null,
  media_name: null,
  interactive_payload: null,
  ...over,
});

/** A file of the family, a photo by default. */
export const aFile = (over: Partial<FamilyMessage> = {}): FamilyMessage =>
  wrote(null, { media_mime: 'image/jpeg', interactive_payload: { type: 'image' }, ...over });

/** What the office wrote to the family from the platform. */
export const aSent = (over: Partial<FamilyMessage> = {}): FamilyMessage =>
  wrote('Hello', {
    direction: 'outbound',
    dedup_key: `admin:${PHONE}:r1`,
    created_by: 'admin-1',
    ...over,
  });

export const aTeachers = (over: Partial<FamilyMessage> = {}): FamilyMessage =>
  aSent({ dedup_key: `teacher:t1:${PHONE}:r1`, sent_by_teacher_id: 't1', ...over });
