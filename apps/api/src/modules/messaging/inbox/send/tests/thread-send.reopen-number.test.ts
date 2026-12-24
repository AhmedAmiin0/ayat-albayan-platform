import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TemplateView, ThreadTemplate } from '@ab/shared';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import type { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import type { ReopenPick, TemplateRegistry } from '@/modules/messaging/whatsapp';
import type { Outbox } from '@/modules/messaging/inbox/send/outbox';
import {
  ThreadSendService,
  type ThreadSend,
} from '@/modules/messaging/inbox/send/thread-send.service';

// POST /threads/:phone/template with reopen: true, unchanged for every client, now queued from
// the number the closed chat was on when ReopenPick moves it.

const NOW = new Date('2026-11-14T09:00:00Z');
const REQ = 'c0000000-0000-4000-8000-000000000001';
const STAMP = { dedup: `reopen:${PHONE}:2026-11-14`, expiresAt: '2026-11-15T09:00:00.000Z' };
const queries = { thread: vi.fn() };
const templates = { approved: vi.fn() };
const outbox = { queue: vi.fn() };
const stamp = vi.fn();
const TEMPLATE = {
  key: 'free_trial_invite',
  meta_name: 'free_trial_invite',
  language: 'ar',
  line: 'chat',
  params: [],
  buttons: [],
  header_format: null,
  status: 'approved',
  sales_starter: true,
  body_ar: 'أهلًا',
} as unknown as TemplateView;

function service(): ThreadSendService {
  const s = new ThreadSendService(
    queries as unknown as ThreadsRepo,
    templates as unknown as TemplateRegistry,
    outbox as unknown as Outbox,
  );
  Object.assign(s, { reopens: { stamp } as unknown as ReopenPick });
  return s;
}
const input = { key: 'free_trial_invite', params: {}, clientRequestId: REQ, reopen: true };
const ask = (over: Partial<ThreadSend<ThreadTemplate>> = {}): ThreadSend<ThreadTemplate> => ({
  phone: PHONE,
  input,
  actorId: 'u1',
  ...over,
});
const queued = () => outbox.queue.mock.calls[0]?.[0] as Record<string, unknown>;

beforeEach(() => {
  vi.resetAllMocks();
  queries.thread.mockResolvedValue(threadRow());
  templates.approved.mockResolvedValue(TEMPLATE);
  outbox.queue.mockImplementation(async (row: object) => ({
    view: { id: 'm1', ...row },
    replayed: false,
  }));
});

describe("ThreadSendService.template: a staff-picked reopen from the chat's own number", () => {
  it('moved to notifications: queued stamped notifications under the reopen key', async () => {
    stamp.mockResolvedValue({ ...STAMP, from: { line: 'notifications', number_id: 'n-2' } });
    await service().template(ask(), NOW);
    expect(stamp).toHaveBeenCalledWith(
      expect.objectContaining({ template: TEMPLATE, teacher: false }),
    );
    expect(queued()).toMatchObject({
      dedup_key: STAMP.dedup,
      line: 'notifications',
      number_id: 'n-2',
    });
  });

  it("not moved: the template's own stamp, as before", async () => {
    stamp.mockResolvedValue(STAMP);
    await service().template(ask(), NOW);
    expect(queued()).not.toHaveProperty('line', 'notifications');
    expect(queued()).not.toHaveProperty('number_id');
  });

  it('a teacher picks it: the stamp is asked for a teacher (stays on chat)', async () => {
    stamp.mockResolvedValue(STAMP);
    const scope = { teacherId: 't1', teacherName: 'م', phones: new Set([PHONE]), ownPhone: null };
    await service().template(ask({ scope }), NOW);
    expect(stamp).toHaveBeenCalledWith(expect.objectContaining({ teacher: true }));
  });
});
