import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BUCKETS } from '@/common/storage/storage.paths';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';
import { ArchiveReadsRepo } from './db/archive-reads.repo';
import { DriveBackupBuckets } from './drive-backup.buckets';
import { DriveBackupCopies } from './drive-backup.copies';
import { DriveBackupSettings } from './drive-backup.settings';

const T = 'drive_backup_objects';
const ARCHIVES = 'drive_backup_archives';
const bucket = BUCKETS.staffPapers;
const file = (key: string, added_at = '2026-12-01T08:00:00.123456+00:00') => ({ key, added_at });
const [A, B] = [file('m1/a.pdf'), file('m1/b.pdf')];

interface Given {
  copied?: object;
  /** The answer about the archives nobody confirmed. */
  archive?: object;
  /** hr_papers_backup. */
  on?: boolean;
}

const setup = ({ copied = { data: [] }, archive = {}, on = false }: Given = {}) => {
  const t = fakeDb({ [T]: [copied], [ARCHIVES]: [archive] });
  const all = async () => ({ ...SETTING_DEFAULTS, hr_papers_backup: on });
  const buckets = new DriveBackupBuckets(new DriveBackupSettings({ all }));
  const repos = [new ArchiveObjectsRepo(t.db), new ArchiveReadsRepo(t.db)] as const;
  return { ...t, copies: new DriveBackupCopies(...repos, buckets) };
};

describe('DriveBackupCopies.among: the files recorded as copied', () => {
  it('names them in one read, whatever their folder, with the switch off too', async () => {
    const t = setup({ copied: { data: [{ key: A.key }, { key: A.key }] } });
    expect(await t.copies.among({ bucket, files: [A, B] })).toEqual(new Set([A.key]));
    expect(t.trips).toEqual([T]);
    expect(t.calls.filter((c) => ['eq', 'in'].includes(c.method)).map((c) => c.args)).toEqual([
      ['bucket', 'staff-papers'],
      ['key', [A.key, B.key]],
    ]);
  });

  it('asks nothing for no files', async () => {
    const t = setup({ on: true });
    expect(await t.copies.among({ bucket, files: [] })).toEqual(new Set());
    expect(t.trips).toEqual([]);
  });

  it.each([
    ['recorded files', { copied: { error: { message: 'boom' } } }, 'copies read'],
    ['archives', { archive: { error: { message: 'boom' } }, on: true }, 'unconfirmed read'],
  ])('says what failed when the read of the %s does', async (_label, given, what) => {
    const among = setup(given).copies.among({ bucket, files: [A] });
    await expect(among).rejects.toThrow(`drive backup ${what} failed: boom`);
  });
});

describe('DriveBackupCopies.among: an archive nobody confirmed may hold a file', () => {
  const archive = { data: { started_at: '2026-12-05T02:00:00.5+00:00' } };
  const later = file('m1/later.pdf', '2026-12-05T02:00:00.501+00:00');

  it('names a file that was there when the last such archive began, and no later one', async () => {
    const t = setup({ archive, on: true });
    expect(await t.copies.among({ bucket, files: [A, later] })).toEqual(new Set([A.key]));
    expect(t.argsOf(ARCHIVES, 'neq')).toEqual(['status', 'done']);
    expect(t.argsOf(ARCHIVES, 'or')).toEqual(['status.eq.uploading,drive_file_id.not.is.null']);
    expect(t.argsOf(ARCHIVES, 'order')).toEqual(['started_at', { ascending: false }]);
  });

  it('keeps what is recorded beside it', async () => {
    const t = setup({ copied: { data: [{ key: later.key }] }, archive, on: true });
    const found = await t.copies.among({ bucket, files: [A, later] });
    expect(found).toEqual(new Set([A.key, later.key]));
  });

  it('names nothing while there is no such archive', async () => {
    expect(await setup({ on: true }).copies.among({ bucket, files: [A] })).toEqual(new Set());
  });

  it('nor for a bucket that is not copied: the papers with their switch off', async () => {
    const t = setup({ archive, on: false });
    expect(await t.copies.among({ bucket, files: [A] })).toEqual(new Set());
    expect(t.trips).toEqual([T]);
  });
});
