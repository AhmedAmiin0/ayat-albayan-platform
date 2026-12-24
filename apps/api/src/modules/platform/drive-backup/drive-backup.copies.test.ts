import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BUCKETS } from '@/common/storage/storage.paths';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';
import { DriveBackupCopies } from './drive-backup.copies';

const T = 'drive_backup_objects';
const bucket = BUCKETS.staffPapers;

const setup = (...answers: object[]) => {
  const t = fakeDb({ [T]: answers });
  return { ...t, copies: new DriveBackupCopies(new ArchiveObjectsRepo(t.db)) };
};

describe('DriveBackupCopies.among', () => {
  it('names the files with a copy, in one read, whatever their folder or version', async () => {
    const t = setup({ data: [{ key: 'm1/a.pdf' }, { key: 'm1/a.pdf' }] });
    const found = await t.copies.among({ bucket, keys: ['m1/a.pdf', 'm1/b.pdf'] });
    expect(found).toEqual(new Set(['m1/a.pdf']));
    expect(t.trips).toEqual([T]);
    expect(t.calls.filter((c) => ['eq', 'in'].includes(c.method)).map((c) => c.args)).toEqual([
      ['bucket', 'staff-papers'],
      ['key', ['m1/a.pdf', 'm1/b.pdf']],
    ]);
  });

  it('asks nothing for no files', async () => {
    const t = setup();
    expect(await t.copies.among({ bucket, keys: [] })).toEqual(new Set());
    expect(t.trips).toEqual([]);
  });

  it('says what failed when the read does', async () => {
    const t = setup({ error: { message: 'boom' } });
    await expect(t.copies.among({ bucket, keys: ['m1/a.pdf'] })).rejects.toThrow(
      'drive backup copies read failed: boom',
    );
  });
});
