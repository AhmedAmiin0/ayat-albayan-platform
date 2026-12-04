import { staffMaySend, triesAfterWindow } from '@ab/client-core';
import type { ThreadView } from '@ab/shared';
import { sendState } from '@/inbox/thread/hooks/chat-window';

const isTeacherThread = (thread: ThreadView | null): boolean =>
  !!thread?.teacher_id && !thread.guardian_id;

/** What the composer may do in this chat now: the 24 h window, a Kapso try, a teacher's chat. */
export function chatGate(thread: ThreadView | null, now: Date, staff: boolean) {
  const chat = sendState(thread, now);
  return {
    open: chat.open,
    // A Kapso chat line still tries every staff send after the window.
    trying: triesAfterWindow(chat, staff),
    may: staffMaySend(chat, staff),
    teacher: isTeacherThread(thread),
  };
}
