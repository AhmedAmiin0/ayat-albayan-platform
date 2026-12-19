import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { McpRepo } from '@/common/auth/mcp';

const NOW = '2026-12-19T10:00:00.000Z';
const hash = 'a'.repeat(64);
const callsOf = (calls: ReturnType<typeof fakeDb>['calls'], method: string) =>
  calls.filter((c) => c.table === 'mcp_sessions' && c.method === method).map((c) => c.args);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
});
afterEach(() => vi.useRealTimers());

describe('McpRepo.owner: only a live credential of an active admin', () => {
  it('filters on the digest, expiry, admin role and an enabled profile', async () => {
    const { db, calls } = fakeDb({ mcp_sessions: [{ data: { profile_id: 'p1' } }] });
    expect(await new McpRepo(db).owner(hash)).toBe('p1');
    expect(callsOf(calls, 'eq')).toEqual([
      ['token_hash', hash],
      ['profiles.role', 'admin'],
    ]);
    expect(callsOf(calls, 'gt')).toEqual([['expires_at', NOW]]);
    expect(callsOf(calls, 'is')).toEqual([['profiles.disabled_at', null]]);
  });

  it('answers null when no row matches', async () => {
    const { db } = fakeDb({ mcp_sessions: [{ data: null }] });
    expect(await new McpRepo(db).owner(hash)).toBeNull();
  });
});

describe('McpRepo.expires: when the live credential of the caller ends', () => {
  it('reads only an unexpired row of this profile', async () => {
    const { db, calls } = fakeDb({ mcp_sessions: [{ data: { expires_at: NOW } }] });
    expect(await new McpRepo(db).expires('p1')).toBe(NOW);
    expect(callsOf(calls, 'eq')).toEqual([['profile_id', 'p1']]);
    expect(callsOf(calls, 'gt')).toEqual([['expires_at', NOW]]);
  });

  it('answers null without a live credential', async () => {
    const { db } = fakeDb({ mcp_sessions: [{ data: null }] });
    expect(await new McpRepo(db).expires('p1')).toBeNull();
  });
});

describe('McpRepo writes', () => {
  it('replaces the one credential of a profile and deletes it on revoke', async () => {
    const { db, calls } = fakeDb({ mcp_sessions: [{}, {}] });
    const repo = new McpRepo(db);
    await repo.save('p1', hash, NOW);
    await repo.revoke('p1');
    expect(callsOf(calls, 'upsert')).toEqual([
      [{ profile_id: 'p1', token_hash: hash, expires_at: NOW }],
    ]);
    expect(callsOf(calls, 'eq')).toEqual([['profile_id', 'p1']]);
  });

  it('a failed read is a 500 naming the code', async () => {
    const { db } = fakeDb({ mcp_sessions: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new McpRepo(db).owner(hash))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
