// Test helper: AtSend over stand-ins (not a test).
import { vi } from 'vitest';
import type { MarketingStops } from '@/common/rules/marketing';
import { AtSend } from '@/modules/messaging/whatsapp/sender/origin/at-send';
import type { AtSendRepo } from '@/modules/messaging/whatsapp/sender/origin/at-send.repo';
import { BeforeSendRegistry } from '@/modules/messaging/whatsapp/sender/origin/before-send.registry';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';

export const NOW = new Date('2026-12-25T08:00:00Z');
export const LATER = new Date('2026-12-25T09:00:00Z');

export function world(opts: { allowed?: boolean } = {}) {
  const queries = {
    staffAtSend: vi.fn(async () => undefined),
    expire: vi.fn(async () => undefined),
  };
  const repo = { reschedule: vi.fn(async () => undefined) };
  const open =
    (opts.allowed ?? true)
      ? []
      : [{ channel: 'whatsapp', external_id: 'x', source: 'word', created_at: '' }];
  const marketing = { open: vi.fn(async () => open) };
  const owners = new BeforeSendRegistry();
  const atSend = new AtSend(
    queries as unknown as SenderRepo,
    owners,
    repo as unknown as AtSendRepo,
    marketing as unknown as MarketingStops,
  );
  return { atSend, queries, repo, marketing, owners };
}

export const base: Partial<DueMessage> = {
  template_key: null,
  body: 'نص',
  lesson: null,
  lesson_id: null,
};
export const job = (row: Partial<DueMessage>) => ({
  row: dueMessage({ ...base, ...row }),
  now: NOW,
});
export const origin = (kind: string): Partial<DueMessage> => ({
  origin_kind: kind,
  origin_id: '3e9f4d85-0ca1-4f31-80b1-4d5e6f708192',
  send_lane: 'slow',
});
