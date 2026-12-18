const PHONE_CHARS = /^\+?[0-9\u0660-\u0669\u06F0-\u06F9\s().-]+$/;
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/g;

/**
 * A chat's name as a teacher may read it: a contact saved under its number is null (the screen
 * shows its kind label), as the /threads mask does (docs/71 Part 2).
 */
export const teacherName = (name: string | null): string | null =>
  name !== null && PHONE_CHARS.test(name) && (name.match(DIGIT)?.length ?? 0) >= 7 ? null : name;
