import { dateClockText } from '@ab/time';
import type { CopyMessage, CopyOptions } from './multi-copy.types';

const DAY_MONTH = { day: 'numeric', month: 'short' } as const;

const isShared = (m: CopyMessage): boolean => m.kind !== 'note';

const byTime = (a: CopyMessage, b: CopyMessage): number => Date.parse(a.at) - Date.parse(b.at);

const bodyOf = (m: CopyMessage, opts: CopyOptions): string =>
  m.text?.trim() ? m.text : opts.mediaLabel;

const blockOf = (m: CopyMessage, opts: CopyOptions): string =>
  `${m.sender} · ${dateClockText(new Date(m.at), opts.clock, DAY_MONTH)}\n${bodyOf(m, opts)}`;

/**
 * Several selected messages → one text, oldest first. A note is never sent, forwarded or copied
 * by multi-select (docs/77-crm-inbox-plan, global constraints), so notes are left out.
 */
export const copyMessages = (messages: readonly CopyMessage[], opts: CopyOptions): string =>
  messages
    .filter(isShared)
    .sort(byTime)
    .map((m) => blockOf(m, opts))
    .join('\n\n');
