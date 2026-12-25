import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';
import { ArchiveReadsRepo } from './db/archive-reads.repo';
import { DriveBackupCopies } from './drive-backup.copies';

const T = 'drive_backup_objects';
const ARCHIVES = 'drive_backup_archives';
const file = (key: string, added_at = '2026-12-01T08:00:00.123456+00:00') => ({ key, added_at });
const [A, B] = [file('m1/a.pdf'), file('m1/b.pdf')];

interface Given {
  copied?: object;
  /** The answer about the archives with papers that nobody confirmed. */
  archive?: object;
}

const setup = ({ copied = { data: [] }, archive = {} }: Given = {}) => {
  const t = fakeDb({ [T]: [copied], [ARCHIVES]: [archive] });
  return {
    ...t,
    copies: new DriveBackupCopies(new ArchiveObjectsRepo(t.db), new ArchiveReadsRepo(t.db)),
  };
};

describe('DriveBackupCopies.ofPapers: the files recorded as copied', () => {
  it('names them in one read, whatever their folder', async () => {
    const t = setup({ copied: { data: [{ key: A.key }, { key: A.key }] } });
    expect(await t.copies.ofPapers([A, B])).toEqual(new Set([A.key]));
    expect(t.trips.toSorted()).toEqual([ARCHIVES, T]);
    const asked = t.calls.filter((c) => c.table === T && ['eq', 'in'].includes(c.method));
    expect(asked.map((c) => c.args)).toEqual([
      ['bucket', 'staff-papers'],
      ['key', [A.key, B.key]],
    ]);
  });

  it('asks nothing for no files', async () => {
    const t = setup();
    expect(await t.copies.ofPapers([])).toEqual(new Set());
    expect(t.trips).toEqual([]);
  });

  it.each([
    ['recorded files', { copied: { error: { message: 'boom' } } }, 'copies read'],
    ['archives', { archive: { error: { message: 'boom' } } }, 'unconfirmed read'],
  ])('says what failed when the read of the %s does', async (_label, given, what) => {
    const asked = setup(given).copies.ofPapers([A]);
    await expect(asked).rejects.toThrow(`drive backup ${what} failed: boom`);
  });
});

describe('DriveBackupCopies.ofPapers: an archive nobody confirmed may hold a file', () => {
  const archive = { data: { started_at: '2026-12-05T02:00:00.5+00:00' } };
  const later = file('m1/later.pdf', '2026-12-05T02:00:00.501+00:00');

  it('names a file that was there when the last such archive began, and no later one', async () => {
    const t = setup({ archive });
    expect(await t.copies.ofPapers([A, later])).toEqual(new Set([A.key]));
  });

  it('keeps what is recorded beside it', async () => {
    const t = setup({ copied: { data: [{ key: later.key }] }, archive });
    expect(await t.copies.ofPapers([A, later])).toEqual(new Set([A.key, later.key]));
  });

  it('names nothing while there is no such archive', async () => {
    expect(await setup().copies.ofPapers([A])).toEqual(new Set());
  });
});
