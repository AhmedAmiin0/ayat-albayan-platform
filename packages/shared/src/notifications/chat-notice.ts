/** The `open` value of a notice whose place is the family's chat. */
export const OPEN_CHAT = 'chat';

/** The push and bell data of a notice that opens the family's chat; the student is the fallback. */
export function chatNoticeData(studentId: string, phone: string): Record<string, string> {
  return { studentId, open: OPEN_CHAT, phone };
}
