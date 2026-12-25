// The campaigns' repo stand-ins for the HTTP tests (test-only); every read answers «nothing».
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import { vi } from 'vitest';

export const B1 = 'b7100000-0000-4000-8000-000000000001';
export const SENDER = 'b7100000-0000-4000-8000-000000000002';
export const TAG = 'b7100000-0000-4000-8000-000000000003';
export const AT = '2027-01-02T08:00:00.000Z';

export const draftRecord = (over: Record<string, unknown> = {}) => ({
  id: B1,
  name: 'حملة جديدة',
  state: 'draft',
  wait_reason: null,
  held_reason: null,
  sender_key: null,
  template_key: null,
  params: {},
  audience: null,
  starts_at: null,
  started_at: null,
  finished_at: null,
  per_minute: 20,
  day_cap: 250,
  people_total: null,
  left_out: {},
  tests_sent: 0,
  last_test_at: null,
  copy_of: null,
  version: 1,
  created_at: AT,
  ...over,
});

export function broadcastMocks() {
  const settings = {
    all: vi.fn((): Promise<AcademySettings> => Promise.resolve({ ...SETTING_DEFAULTS })),
  };
  const broadcasts = {
    page: vi.fn((): Promise<Record<string, unknown>[]> => Promise.resolve([])),
    one: vi.fn((): Promise<Record<string, unknown> | null> => Promise.resolve(null)),
    create: vi.fn((): Promise<string> => Promise.resolve(B1)),
    patchDraft: vi.fn((): Promise<string | null> => Promise.resolve(null)),
    ownView: vi.fn((): Promise<unknown> => Promise.resolve(null)),
  };
  const reads = {
    counts: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    preview: vi.fn((): Promise<unknown> => Promise.resolve(null)),
    people: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    facts: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    templates: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    running: vi.fn((): Promise<{ sender_key: string | null; day_cap: number }[]> =>
      Promise.resolve([]),
    ),
    room: vi.fn((): Promise<number> => Promise.resolve(250)),
    todayRows: vi.fn((): Promise<number> => Promise.resolve(0)),
    defaultSender: vi.fn((): Promise<string | null> => Promise.resolve(null)),
    tag: vi.fn((): Promise<number> => Promise.resolve(0)),
    liveTag: vi.fn((): Promise<boolean> => Promise.resolve(true)),
  };
  const run = {
    sectionOn: vi.fn((): Promise<boolean> => Promise.resolve(true)),
    sendCheck: vi.fn((): Promise<unknown> => Promise.resolve({ found: false })),
    move: vi.fn((): Promise<{ data: unknown; error: unknown }> =>
      Promise.resolve({ data: { changed: true, state: 'running', version: 2 }, error: null }),
    ),
    pauseAll: vi.fn((): Promise<number> => Promise.resolve(0)),
    slice: vi.fn((): Promise<unknown> => Promise.resolve({ campaigns: [] })),
    test: vi.fn((): Promise<unknown> => Promise.resolve({ ok: true })),
    due: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
  };
  const job = { kick: vi.fn((): Promise<void> => Promise.resolve()) };
  const audit = { log: vi.fn(() => Promise.resolve()) };
  return { settings, broadcasts, reads, run, job, audit };
}
export type BroadcastMocks = ReturnType<typeof broadcastMocks>;
