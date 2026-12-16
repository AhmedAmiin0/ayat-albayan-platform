import type { ForwardResult, ThreadView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { t, ltr } from '@ab/mobile-kit';
import { kindLabel, shownName } from '@/inbox/shared/format';
import type { ChatNoticeValue } from './chat-actions';

type Named = Pick<ThreadView, 'display_name' | 'guardian_id' | 'teacher_id' | 'lead_id'>;

/**
 * The chat's name, else its number (isolated, so an RTL line keeps its digits in order). A
 * teacher's key is an opaque ref (docs/71 §2): she gets who the chat is, never the key.
 */
export const contactName = (th: Named | null, key: string, teacher: boolean): string =>
  shownName(th?.display_name, teacher) ?? (teacher ? kindLabel(th) : ltr(formatPhone(key)));

export const chatName = (th: Named & Pick<ThreadView, 'phone_e164'>, teacher: boolean): string =>
  contactName(th, th.phone_e164, teacher);

export function forwardNotice(
  results: readonly ForwardResult[],
  nameOf: (phone: string) => string,
): ChatNoticeValue {
  const sent = results.filter((r) => r.sent).length;
  const details = results.flatMap((r) =>
    r.sent ? [] : [`${nameOf(r.phone)}: ${t.inbox.forward.skip[r.reason]}`],
  );
  const text = t.inbox.forward.result
    .replace('{sent}', String(sent))
    .replace('{skipped}', String(details.length));
  return details.length ? { text, details } : { text };
}

export const selectedLine = (count: number, max: number): string =>
  t.inbox.forward.selected.replace('{count}', String(count)).replace('{max}', String(max));
