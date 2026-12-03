import { resolveSavedReply, type SavedReply } from '@ab/shared';
import {
  getDraft,
  keptFailed,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { fillComposer, slashQuery } from '@/features/messaging/inbox/saved-replies/lib/filter';
import { setStaged } from '@/features/messaging/inbox/saved-replies/lib/staged-store';

type ReplyValues = Parameters<typeof resolveSavedReply>[1];

/** True when a pick replaces the whole box content (its «/» token, or nothing typed). */
const replacesBox = (text: string): boolean => slashQuery(text) !== null || !text.trim();

const stagedOf = (reply: SavedReply) =>
  reply.attachment
    ? {
        replyId: reply.id,
        attachment: reply.attachment,
        requestId: crypto.randomUUID(),
        failed: null,
      }
    : null;

/** A pick fills the box; nothing leaves before send. */
export function pickReply(phone: string, values: ReplyValues, reply: SavedReply): void {
  const before = getDraft(phone).text;
  const failed = keptFailed(getDraft(phone).failed);
  setDraft(phone, { text: fillComposer(before, resolveSavedReply(reply.body, values)), failed });
  const next = stagedOf(reply);
  // A pick that replaces the box (a «/» token or an empty box) replaces its file too;
  // one added after text keeps it.
  if (next || replacesBox(before)) setStaged(phone, next);
}

/** Puts the caret back at the box's end (after a pick or close the picker's search had focus). */
export function focusBox(id: string): void {
  requestAnimationFrame(() => {
    const box = document.getElementById(id);
    if (!(box instanceof HTMLTextAreaElement)) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  });
}
