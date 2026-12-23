import { describe, expect, it, vi } from 'vitest';
import { callsKeys } from '../calls.keys';
import { ACTIVE_POLL_MS, callQueries, CALLS_SAFETY_MS, LIVE_POLL_MS } from '../calls.query-options';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { CALL } from './calls.test-util';

const polled = answeringCall([]);
const client = polled.call;

describe('activeCallsQuery (mobile: foreground only, docs/28 §9)', () => {
  const { activeCallsQuery } = callQueries(client);
  it('polls only while on (and in the foreground); faster during my call', () => {
    const interval = (input: Parameters<typeof activeCallsQuery>[0]) =>
      activeCallsQuery(input).refetchInterval;
    expect(interval({ enabled: true, live: false })).toBe(ACTIVE_POLL_MS);
    expect(interval({ enabled: true, live: true, polling: true })).toBe(LIVE_POLL_MS);
    expect(interval({ enabled: true, live: true, polling: false })).toBe(false);
    expect(interval({ enabled: false, live: false })).toBe(false);
    expect(activeCallsQuery({ enabled: false, live: false }).enabled).toBe(false);
  });

  it('the calls channel is subscribed: rings come as events, a slow net catches a lost one', () => {
    const interval = (input: Parameters<typeof activeCallsQuery>[0]) =>
      activeCallsQuery(input).refetchInterval;
    expect(CALLS_SAFETY_MS).toBe(10_000);
    expect(interval({ enabled: true, live: false, subscribed: true })).toBe(CALLS_SAFETY_MS);
    expect(interval({ enabled: true, live: true, subscribed: true })).toBe(LIVE_POLL_MS);
    expect(interval({ enabled: true, live: false, subscribed: false })).toBe(ACTIVE_POLL_MS);
    expect(interval({ enabled: false, live: false, subscribed: true })).toBe(false);
  });

  it('stamps each poll with when it started', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(42);
    await expect(activeCallsQuery({ enabled: true, live: false }).queryFn()).resolves.toEqual({
      startedAt: 42,
      rows: [],
    });
    vi.restoreAllMocks();
  });
});

describe('the call routes', () => {
  it('reads one chat of the log by its encoded number', async () => {
    await callQueries(client).callListQuery({ enabled: true, phone: '+1' }).queryFn();
    expect(polled.reads().map((r) => r.path)).toContain('/calls?phone=%2B1&limit=50');
  });
});

describe('the calls queries', () => {
  it('keys each query from the calls key factory', () => {
    const queries = callQueries(client);
    expect(queries.callConfigQuery.queryKey).toEqual(callsKeys.config);
    expect(queries.activeCallsQuery({ enabled: true, live: false }).queryKey).toEqual(
      callsKeys.active,
    );
    expect(queries.callListQuery({ enabled: true, phone: null }).queryKey).toEqual(
      callsKeys.list(null),
    );
    expect(queries.callPermissionQuery('+1').queryKey).toEqual(callsKeys.permission('+1'));
  });

  it('polls the log only while calls are on', () => {
    const { callListQuery } = callQueries(client);
    expect(callListQuery({ enabled: true, phone: null }).refetchInterval).toBe(10_000);
    expect(callListQuery({ enabled: false, phone: null }).refetchInterval).toBe(false);
  });

  it('polls the log once a minute while the calls channel is subscribed', () => {
    const { callListQuery } = callQueries(client);
    const log = callListQuery({ enabled: true, phone: null, subscribed: true });
    expect(log.refetchInterval).toBe(60_000);
    expect(callListQuery({ enabled: false, phone: null, subscribed: true }).refetchInterval).toBe(
      false,
    );
  });

  it('reads the config, the log of one chat or of all, and a number permission', async () => {
    const api = answeringCall([CALL]);
    const queries = callQueries(api.call);
    const all = queries.callListQuery({ enabled: true, phone: null });
    await expect(all.queryFn()).resolves.toEqual([CALL]);
    await queries.callListQuery({ enabled: true, phone: '+966501234567' }).queryFn();
    const permission = { state: 'granted', expires_at: null };
    api.answer('GET', '/calls/permission/%2B966501234567', permission);
    const asked = queries.callPermissionQuery('+966501234567');
    await expect(asked.queryFn()).resolves.toEqual(permission);
    const config = { enabled: false, available: false, canCall: false, iceServers: [] };
    api.answer('GET', '/calls/config', config);
    await expect(queries.callConfigQuery.queryFn()).resolves.toEqual(config);
    expect(api.reads().map((r) => r.path)).toEqual([
      '/calls?limit=100',
      '/calls?phone=%2B966501234567&limit=50',
      '/calls/permission/%2B966501234567',
      '/calls/config',
    ]);
  });
});
