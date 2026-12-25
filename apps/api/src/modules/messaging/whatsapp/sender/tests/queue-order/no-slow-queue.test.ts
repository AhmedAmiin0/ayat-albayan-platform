import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  setNumbersOverlay,
  type OverlayNumber,
} from '@/common/configuration/integrations/numbers-overlay';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import type { NumberRoutes } from '@/modules/messaging/whatsapp/numbers/number-routes';
import { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import type { MessageWorker, SendJob } from '@/modules/messaging/whatsapp/sender/message.worker';
import { dueMessage, fakeSwitches } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';

// The queue with no slow-lane row: the rows each pass hands the worker, in order, and the round
// trips it makes, for a mixed queue in legacy and in module mode. Written against the sender as
// it was before the slow lane; it must stay as it is.

vi.mock('@/modules/messaging/whatsapp/numbers/number-route', () => ({
  routeOf: (
    _pass: unknown,
    { row }: { row: { line: string | null; number_id: string | null } },
  ) => ({
    numberId: row.number_id ?? (row.line === 'chat' ? 'n-one' : 'n-two'),
  }),
}));

const NOW = new Date('2026-12-25T08:00:00Z');
const at = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString();
const QUEUE = [
  dueMessage({ id: 'chat-text', template_key: null, body: 'نص', line: 'chat', created_at: at(9) }),
  dueMessage({ id: 'reminder', template_key: 'lesson_reminder_24h', created_at: at(8) }),
  dueMessage({ id: 'template', template_key: 'booking_confirmation', created_at: at(7) }),
  dueMessage({
    id: 'held-text',
    template_key: null,
    body: 'نص',
    line: 'chat',
    phone_e164: '+966500071201',
    created_at: at(6),
  }),
  dueMessage({ id: 'retry', attempts: 1, created_at: at(5), phone_e164: '+966500071202' }),
  dueMessage({
    id: 'other-number',
    template_key: null,
    body: 'نص',
    line: 'chat',
    number_id: 'n-two',
    phone_e164: '+966500071203',
    created_at: at(4),
  }),
];
const laneRows = (lane: 'chat' | 'main' | undefined) =>
  QUEUE.filter((r) => lane === undefined || (lane === 'chat') === (r.line === 'chat'));

const NUMBERS = ['n-one', 'n-two'].map((id, i) => ({
  id,
  label: id,
  purpose: i === 0 ? 'chat' : 'notifications',
  phone_number_id: `p-${id}`,
  waba_id: null,
  enabled: true,
  is_default: true,
  fallback_rank: 0,
  created_at: at(99),
  env: null,
  appSecret: null,
})) as unknown as OverlayNumber[];

/** One timer pass of `lane` over the rows it would read: what the worker got, and the reads. */
async function pass(lane: 'chat' | 'main' | undefined) {
  const due = laneRows(lane);
  const fake = fakeDb({ messages: [{ data: [{ id: 'probe' }] }, { data: due }] });
  const repo = new SenderRepo(fake.db);
  vi.spyOn(repo, 'approvedTemplates').mockResolvedValue([]);
  const order: string[] = [];
  const worker = {
    process: vi.fn(async (job: SendJob) => {
      order.push(`${job.row.id}@${job.route?.numberId ?? '-'}`);
      return 'sent';
    }),
    deferRest: vi.fn(),
    release: vi.fn(async () => 0),
  };
  const gate = fakeSwitches();
  gate.open.mockResolvedValue(true);
  gate.automaticOn.mockResolvedValue(true);
  const route = { numbers: [], ruleNumbers: new Map(), approvals: {} };
  const routes = { pass: vi.fn(async () => ({ pass: route, templates: [] })) };
  const sender = new MessageSender(
    gate as unknown as SendGate,
    repo,
    worker as unknown as MessageWorker,
    routes as unknown as NumberRoutes,
  );
  const summary = await sender.runOnce(NOW, lane ? { lane } : {});
  return { lane: lane ?? 'all', trips: fake.trips, order, summary };
}

async function passes(mode: 'legacy' | 'module') {
  setNumbersOverlay(mode === 'legacy' ? null : { values: {}, numberIds: {}, numbers: NUMBERS });
  return [await pass('chat'), await pass('main'), await pass(undefined)];
}

describe('a queue without slow rows', () => {
  beforeEach(() => vi.useRealTimers());
  afterEach(() => setNumbersOverlay(null));

  it.each(['legacy', 'module'] as const)(
    '%s mode: the same rows, order and reads as before',
    async (mode) => {
      await expect(JSON.stringify(await passes(mode), null, 2)).toMatchFileSnapshot(
        `./no-slow-queue.${mode}.snap.json`,
      );
    },
  );
});
