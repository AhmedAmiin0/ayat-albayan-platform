import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { Db } from '@/common/db/db.module';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { RoomReopenRepo } from '@/modules/teaching/classroom/live/room-reopen/room-reopen.repo';

const repo = (db: Db, minutes = 10) =>
  new RoomReopenRepo(db, readerOf(ClassroomSettings, { end_for_all_before_min: minutes }));

describe('RoomReopenRepo', () => {
  it('clears room_ended_at only where it is set, and touches no other column', async () => {
    const { db, argsOf } = fakeDb({ lessons: [{ data: [{ id: 'l1' }] }] });
    await expect(repo(db).clear('l1')).resolves.toBe(true);
    expect(argsOf('lessons', 'update')).toEqual([{ room_ended_at: null }]);
    expect(argsOf('lessons', 'eq')).toEqual(['id', 'l1']);
    expect(argsOf('lessons', 'not')).toEqual(['room_ended_at', 'is', null]);
  });

  it('answers false when nothing was ended (or another call cleared it first)', async () => {
    const { db } = fakeDb({ lessons: [{ data: [] }] });
    await expect(repo(db).clear('l1')).resolves.toBe(false);
  });

  it('a failed update is a 500 naming the code', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(repo(db).clear('l1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });

  it('reads the end window from settings', async () => {
    await expect(repo(fakeDb({}).db, 25).endBeforeMin()).resolves.toBe(25);
  });
});
