import { vi } from 'vitest';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import type { NotificationPolicy } from '@/modules/messaging/notification-rules/policy/policy';
import { systemResolver, type PermissionResolver } from '@/common/auth/permissions';
import type { Db } from '@/common/db/db.module';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import type { ExpoTicket } from './expo/expo-push';
import { PushAudience } from './dispatch/push.audience';
import { PushChannels } from './dispatch/push.channels';
import { PushService, type PushTransport } from './push.service';
import type { WebPushSender } from './web/web-push.sender';

/** Tests only. A profile as PushService reads it; disabled_at set = a disabled account. */
type FakeProfile = {
  id: string;
  role: string;
  push_tokens: string[];
  disabled_at?: string | null;
};

const enabled = (profiles: FakeProfile[]) => ({
  is: async (_c: string, v: null) => ({
    data: profiles.filter((p) => (p.disabled_at ?? null) === v),
    error: null,
  }),
});

/** A push_device_sessions row (migration 700). */
type FakeBinding = {
  token: string;
  profile_id: string;
  session_id: string;
  contested_at?: string | null;
  unregistered_at?: string | null;
  ring_channel?: boolean;
  call_screen?: boolean;
};

interface FakePushOptions {
  /** Every upsert hits an existing dedup key. */
  duplicate?: boolean;
  /** Like the unique dedup_key: a key already written answers no row (a repeat). */
  dedup?: boolean;
  /** Default: every profile token bound to its profile, session 'live'. */
  bindings?: FakeBinding[];
  /** Sessions push_live_sessions answers as live; default ['live']. */
  live?: string[];
  /** students rows by login (contact_is_self: an adult student reads as a family). */
  students?: FakeStudent[];
}

interface FakeStudent {
  profile_id: string;
  contact_is_self: boolean;
}
/** students .in('profile_id', ids).eq('contact_is_self', v). */
const studentsIn = (rows: FakeStudent[], ids: string[]) => ({
  eq: async (_c: string, v: boolean) => ({
    data: rows.filter((s) => ids.includes(s.profile_id) && s.contact_is_self === v),
    error: null,
  }),
});

export const ROW_CREATED_AT = '2026-12-17T18:16:00.000Z';
const answer = (ok: (v: unknown) => void) => ok({ data: [], error: null });
/** Any builder chain (.eq, .in, .lte, .is, .select…): awaited, no rows and no error. */
const noRows: object = new Proxy({}, { get: (_t, p) => (p === 'then' ? answer : () => noRows) });

/**
 * A minimal supabase-js double: profiles select (eq role / in ids, then .is('disabled_at', null)),
 * push_device_sessions select, rpc push_live_sessions, push_notifications upsert/update, profiles update.
 */
export function fakePushDb(profiles: FakeProfile[], opts: FakePushOptions = {}) {
  const writes: { table: string; op: string; value: unknown }[] = [];
  const bindings =
    opts.bindings ??
    profiles.flatMap((p) =>
      p.push_tokens.map((token) => ({ token, profile_id: p.id, session_id: 'live' })),
    );
  const live = opts.live ?? ['live'];
  const keys = new Set<string | undefined>();
  const rpc = vi.fn(async (_fn: string, args: { p_ids: string[] }) => ({
    data: args.p_ids.filter((id) => live.includes(id)),
    error: null,
  }));
  const profilesIn = (ids: string[]) => enabled(profiles.filter((p) => ids.includes(p.id)));
  const inBy: Record<string, (ids: string[]) => unknown> = {
    students: (ids) => studentsIn(opts.students ?? [], ids),
    push_device_sessions: async (ids) => ({
      data: bindings.filter((b) => ids.includes(b.token)),
      error: null,
    }),
  };
  const from = vi.fn((table: string) => ({
    select: () => ({
      eq: (_c: string, role: string) => enabled(profiles.filter((p) => p.role === role)),
      in: (_c: string, ids: string[]) => (inBy[table] ?? profilesIn)(ids),
    }),
    upsert: (value: { dedup_key?: string }) => {
      const repeat = opts.duplicate === true || (opts.dedup === true && keys.has(value.dedup_key));
      keys.add(value.dedup_key);
      writes.push({ table, op: 'upsert', value });
      const data = repeat ? [] : [{ id: `row-${writes.length}`, created_at: ROW_CREATED_AT }];
      return { select: async () => ({ data, error: null }) };
    },
    update: (value: unknown) => {
      writes.push({ table, op: 'update', value });
      return noRows;
    },
  }));
  return { db: { from, rpc } as unknown as Db, writes, rpc, from };
}

export const okTickets = (n: number): ExpoTicket[] =>
  Array.from({ length: n }, (_, i) => ({ status: 'ok', id: `t${i}` }));

/** An Expo transport answering ok; `devices()`: every token it was asked to push to, in order. */
export function fakeExpo() {
  const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
  const devices = () => transport.mock.calls.flatMap(([m]) => m.map((x) => x.to));
  return { transport, devices };
}

export function fakeWeb() {
  const send = vi.fn(async () => 0);
  return { web: { send } as unknown as WebPushSender, send };
}

/** A PushService over the fakes; the system roles' permissions unless `resolve` says otherwise. */
export function pushService(
  db: Db,
  opts: {
    transport?: PushTransport;
    web?: WebPushSender;
    resolve?: PermissionResolver;
    policy?: NotificationPolicy;
  } = {},
): PushService {
  const transport = opts.transport ?? vi.fn<PushTransport>();
  const channels = new PushChannels(db, transport, opts.web ?? fakeWeb().web);
  const policy = opts.policy ?? fakePolicy();
  const audience = new PushAudience(db, opts.resolve ?? systemResolver, policy);
  const refs = new ThreadRefs('push-test-secret-0123456789abcdef');
  return new PushService(db, audience, channels, refs);
}
/** The browser and app pushes run after notify*() returns (off the request path): let them end. */
export const flushPushes = () => new Promise((resolve) => setTimeout(resolve, 0));
