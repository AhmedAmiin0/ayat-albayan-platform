const PHONE_CHARS = /^\+?[0-9\u0660-\u0669\u06F0-\u06F9\s().-]+$/;
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/g;
/** 7+ digits, spaces or dashes between them: a phone in a text, as the /threads mask finds it. */
const DIGIT_RUN = /\+?\p{Nd}(?:[\s-]*\p{Nd}){6,}/gu;

/**
 * A chat's name as a teacher may read it: a contact saved under its number is null (the screen
 * shows its kind label), as the /threads mask does (docs/71 Part 2).
 */
export const teacherName = (name: string | null): string | null =>
  name !== null && PHONE_CHARS.test(name) && (name.match(DIGIT)?.length ?? 0) >= 7 ? null : name;

/** A message preview as a teacher may read it: the words stay, every phone in it is masked. */
export const teacherPreview = (text: string | null): string | null =>
  text === null ? null : text.replace(DIGIT_RUN, '•••');
