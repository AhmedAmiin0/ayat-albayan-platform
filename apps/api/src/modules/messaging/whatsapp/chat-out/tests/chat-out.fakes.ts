// Test helper: the chat-out service over stand-ins (not a test).
import { vi } from 'vitest';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import type { ChatOutRepo } from '@/modules/messaging/whatsapp/chat-out/chat-out.repo';
import type { QueueChatInput } from '@/modules/messaging/whatsapp/chat-out/chat-out.schemas';
import { ChatOutService } from '@/modules/messaging/whatsapp/chat-out/chat-out.service';

export const PHONE = '+966500071701';
export const HOUR = 60 * 60_000;
export const input = (over: Partial<QueueChatInput> = {}): QueueChatInput => ({
  contactId: '5ab16fa7-2e13-4153-a2d3-6f708192a3b4',
  sender: { line: 'chat' },
  content: { kind: 'text', body: 'السلام عليكم' },
  lane: 'slow',
  origin: { kind: 'automation', id: '6bc27fb8-3f24-4264-b3e4-708192a3b4c5' },
  dedupKey: 'automation:run-1:step-1',
  expiresAt: null,
  ...over,
});
const template = (key: string, category: string) => ({ key, category });

export function world(
  opts: {
    phone?: string | null;
    lastInboundMsAgo?: number | null;
    /** Per line; a line left out never heard from the person. */
    inbound?: Partial<Record<'chat' | 'notifications', number>>;
    allowed?: boolean;
    queued?: number;
  } = {},
) {
  const ago = opts.lastInboundMsAgo === undefined ? HOUR : opts.lastInboundMsAgo;
  const repo = {
    phoneOf: vi.fn(async () => (opts.phone === undefined ? PHONE : opts.phone)),
    lastInboundAt: vi.fn(async (_phone: string, line: 'chat' | 'notifications') => {
      const msAgo = opts.inbound ? opts.inbound[line] : ago;
      return msAgo === undefined || msAgo === null
        ? null
        : new Date(Date.now() - msAgo).toISOString();
    }),
    queue: vi.fn(async () => opts.queued ?? 1),
    idOf: vi.fn(async () => 'existing-id'),
  };
  const sender = {
    approvedTemplates: vi.fn(async () => [
      template('offer', 'marketing'),
      template('slots', 'utility'),
    ]),
  };
  const marketing = { allowed: vi.fn(async () => opts.allowed ?? true) };
  const service = new ChatOutService(
    repo as unknown as ChatOutRepo,
    sender as unknown as SenderRepo,
    marketing,
  );
  return { service, repo, marketing };
}
