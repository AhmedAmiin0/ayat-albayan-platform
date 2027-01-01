import { isPhoneOnly, maskBody, maskPhones } from '@/common/rules/phone-mask';

/**
 * A person's name as a teacher may read it: a contact saved under its number has none (the screen
 * shows its kind label), as the /threads mask does (docs/71 Part 2).
 */
export const teacherName = (name: string | null): string | null =>
  name === null || isPhoneOnly(name) ? null : maskPhones(name);

/** A message preview as a teacher may read it: the words stay, every phone in it is masked. */
export const teacherPreview = (text: string | null): string | null =>
  text === null ? null : maskBody(text);
