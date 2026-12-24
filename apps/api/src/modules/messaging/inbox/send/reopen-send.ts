import type { TemplateView, ThreadTemplate } from '@ab/shared';
import type { ReopenPick, ReopenStamp } from '@/modules/messaging/whatsapp';
import { messagingWindowOpen, type ThreadRow } from '@/modules/messaging/inbox/threads/threads.mapper';

type SentAs = 'line' | 'key' | 'meta_name' | 'language' | 'crm_name' | 'crm_language';

interface ReopenAsk {
  phone: string;
  actorId: string;
  input: Pick<ThreadTemplate, 'reopen' | 'key'>;
  template: Pick<TemplateView, SentAs>;
  thread: ThreadRow | null;
  now: Date;
  /** A teacher's pick stays on chat (ReopenLine). */
  teacher: boolean;
}

/** The window is closed: an open window sends any template as a plain one. */
const closed = (a: ReopenAsk): boolean =>
  !(a.thread !== null && messagingWindowOpen(a.thread, a.now));

/** Not asked for, but a chat-line template into a closed window: it reopens it all the same. */
const reopensAnyway = (a: ReopenAsk): boolean => a.template.line === 'chat';

const stampOf = (pick: ReopenPick, ask: ReopenAsk): Promise<ReopenStamp> => {
  const by = { actorId: ask.actorId, key: ask.input.key };
  const { phone, template, now, teacher } = ask;
  return pick.stamp({ phone, line: template.line, now, by, template, teacher });
};

/** The reopen dedup key with its 24 h expiry, or null for a plain template send. */
export async function reopenStamp(
  pick: ReopenPick | undefined,
  ask: ReopenAsk,
): Promise<ReopenStamp | null> {
  if (!pick || !closed(ask)) return null;
  if (ask.input.reopen === true) return stampOf(pick, ask);
  return reopensAnyway(ask) ? stampOf(pick, ask).catch(() => null) : null;
}
