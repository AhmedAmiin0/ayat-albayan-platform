import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraSeatsRepo } from '@/modules/teaching/classroom/agora/seats/agora-seats.repo';

const IDENTITY = 'guest-0123456789ab';
const TAKEN: FakeResult = { error: { code: '23505', message: 'duplicate key' } };
const DOWN: FakeResult = { error: { message: 'down' } };

function setup(...results: FakeResult[]) {
  const fake = fakeDb({ agora_seats: results });
  const used = () => fake.calls.map((c) => [c.method, ...c.args]);
  return { repo: new AgoraSeatsRepo(fake.db), used };
}
const { screen_kind: _kind, share_allowed: _share, removed_at: _removed, ...person } = seat();
const row = { ...person, admitted_at: NOW.toISOString() };

describe('AgoraSeatsRepo', () => {
  it('insert says whether the numbers were free; any other failure throws', async () => {
    expect(await setup({}).repo.insert(row)).toBe(true);
    expect(await setup(TAKEN).repo.insert(row)).toBe(false);
    await expect(setup(DOWN).repo.insert(row)).rejects.toThrow();
  });

  it('change writes one seat, and says whether a new screen number was free', async () => {
    const { repo, used } = setup({}, TAKEN);
    expect(await repo.change(1001, { screen_kind: 'board' })).toBe(true);
    expect(used()).toEqual([
      ['update', { screen_kind: 'board' }],
      ['eq', 'uid', 1001],
    ]);
    expect(await repo.change(1001, { screen_uid: 7 })).toBe(false);
    await expect(setup(DOWN).repo.change(1001, {})).rejects.toThrow();
  });

  it('reads a seat by its number, or by its identity in one room', async () => {
    expect(await setup({ data: seat() }).repo.byUid(1001)).toEqual(seat());
    expect(await setup({}).repo.byUid(1001)).toBeNull();
    const { repo, used } = setup({ data: seat() });
    expect(await repo.byIdentity(LESSON_ROOM, IDENTITY)).toEqual(seat());
    expect(used()).toContainEqual(['eq', 'room', LESSON_ROOM]);
    expect(used()).toContainEqual(['eq', 'identity', IDENTITY]);
  });

  it('asks the database for the place of an event; a screen’s number has none', async () => {
    const said = { uid: 1001, seq: 7, at: NOW.toISOString() };
    const placed = { happened_at: '2026-10-05T16:05:00.001+00:00', fresh: false };
    const { db, calls } = fakeDb({ 'rpc:agora_event': [{ data: placed }, {}, DOWN] });
    const repo = new AgoraSeatsRepo(db);
    expect(await repo.placeOf(said)).toEqual({ at: '2026-10-05T16:05:00.001Z', fresh: false });
    const args = { p_uid: 1001, p_seq: 7, p_at: said.at };
    expect(calls[0]?.args).toEqual([args]);
    expect(await repo.placeOf(said)).toEqual({ at: said.at, fresh: true });
    await expect(repo.placeOf(said)).rejects.toThrow();
  });

  it('refuses a row whose role this code does not know', async () => {
    const odd = { ...seat(), role: 'owner' };
    await expect(setup({ data: odd }).repo.byUid(1001)).rejects.toThrow();
  });

  it('inRoom leaves removed people out and reads the newest seats, a bounded number', async () => {
    const { repo, used } = setup({ data: [seat()] });
    expect(await repo.inRoom(LESSON_ROOM)).toEqual([seat()]);
    expect(used()).toContainEqual(['is', 'removed_at', null]);
    expect(used()).toContainEqual(['order', 'admitted_at', { ascending: false }]);
    expect(used().map(([method]) => method)).toContain('limit');
  });

  it('remove stamps the time once, then reads every one of those seats', async () => {
    const both = [seat(), seat({ uid: 1002, screen_uid: 2002, identity: 'guest-2' })];
    const { repo, used } = setup({}, { data: both });
    expect(await repo.remove(LESSON_ROOM, [IDENTITY, 'guest-2'])).toEqual(both);
    expect(used().slice(0, 4)).toEqual([
      ['update', { removed_at: expect.any(String) }],
      ['eq', 'room', LESSON_ROOM],
      ['in', 'identity', [IDENTITY, 'guest-2']],
      ['is', 'removed_at', null],
    ]);
    expect(used().slice(5)).toEqual([
      ['eq', 'room', LESSON_ROOM],
      ['in', 'identity', [IDENTITY, 'guest-2']],
    ]);
  });
});
