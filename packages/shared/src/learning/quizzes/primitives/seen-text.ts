/** Direction marks, spaces of no width and the byte order mark: keyboards add them unseen. */
const UNSEEN = /[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

/** The text as the eye reads it, to compare two of them; the stored one keeps its marks. */
export const seenText = (typed: string): string => typed.replace(UNSEEN, '');
