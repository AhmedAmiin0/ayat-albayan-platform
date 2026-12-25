import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { LESSON_ROOM } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraUsage } from '@/modules/teaching/classroom/agora/usage';
import { AgoraUsageRepo } from '@/modules/teaching/classroom/agora/usage/agora-usage.repo';

const AT = '2026-10-05T16:05:00.000Z';
const DOWN: FakeResult = { error: { message: 'down' } };

function setup(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const used = () => fake.calls.map((c) => [c.method, ...c.args]);
  return { usage: new AgoraUsage(new AgoraUsageRepo(fake.db)), used };
}

describe('AgoraUsage', () => {
  it('reads the month from the one row of agora_usage()', async () => {
    const month = { used_minutes: 7300, unheard: false };
    const { usage, used } = setup({ 'rpc:agora_usage': [{ data: month }] });
    expect(await usage.read()).toEqual(month);
    expect(used().map(([method]) => method)).toContain('single');
  });

  it('a failed read throws: the caller decides, and never reads it as zero hours', async () => {
    await expect(setup({ 'rpc:agora_usage': [DOWN] }).usage.read()).rejects.toThrow();
    await expect(setup({ 'rpc:agora_usage': [{ data: null }] }).usage.read()).rejects.toThrow();
  });

  it('a join stamps its seat, and a late resend never moves the time back', async () => {
    const { usage, used } = setup({ agora_seats: [{}] });
    await usage.joined(1001, AT);
    expect(used()).toEqual([
      ['update', { joined_at: AT }],
      ['eq', 'uid', 1001],
      ['or', `joined_at.is.null,joined_at.lt.${AT}`],
    ]);
  });

  it('a leave counts its seconds once, whatever number left', async () => {
    const { usage, used } = setup({ agora_stays: [{}] });
    const stay = { notice_id: 'n-1', room: LESSON_ROOM, uid: 2001, seconds: 610, left_at: AT };
    await usage.left(stay);
    expect(used()).toEqual([['upsert', stay, { onConflict: 'notice_id', ignoreDuplicates: true }]]);
  });

  it.each([
    ['came in and is still there', { joined_at: AT, left_at: null }, false],
    ['went out after that', { joined_at: AT, left_at: '2026-10-05T16:05:00.001+00:00' }, true],
    ['came back since', { joined_at: AT, left_at: '2026-10-05T16:04:59.999+00:00' }, false],
    ['went out, and the way in was lost', { joined_at: null, left_at: AT }, true],
    ['was never heard of', { joined_at: null, left_at: null }, false],
  ])('has left, or not: %s', async (_what, { joined_at, left_at }, gone) => {
    const stay = left_at === null ? null : { left_at };
    const { usage, used } = setup({
      agora_seats: [{ data: { joined_at } }],
      agora_stays: [{ data: stay }],
    });
    expect(await usage.hasLeft(1001)).toBe(gone);
    expect(used()).toContainEqual(['order', 'left_at', { ascending: false }]);
  });

  it('a failed write throws, so the caller can log it', async () => {
    await expect(setup({ agora_seats: [DOWN] }).usage.joined(1, AT)).rejects.toThrow();
  });
});
