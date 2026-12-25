import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { ArchiveObjectsRepo } from './archive-objects.repo';
import { ArchiveReadsRepo } from './archive-reads.repo';
import { DriveBackupRepo } from './drive-backup.repo';

const ARCHIVE = { folderId: 'f', label: '2026-12-05', part: 1, name: 'add.tar.zst' };
const ROW = { folder_id: 'f', label: '2026-12-05', part: 1, name: 'add.tar.zst' };
const OK: FakeResult = { data: { id: 'a1' } };
const refused = (code: string): FakeResult => ({ error: { code, message: 'no' } });

function start(answers: FakeResult[], withStaffPapers: boolean) {
  const t = fakeDb({ drive_backup_archives: answers });
  const repo = new DriveBackupRepo(t.db, new ArchiveObjectsRepo(t.db), new ArchiveReadsRepo(t.db));
  const rows = () => t.calls.filter((c) => c.method === 'insert').flatMap((c) => c.args);
  return { rows, started: repo.start({ ...ARCHIVE, withStaffPapers }) };
}

describe('DriveBackupRepo.start: whether the archive takes staff papers', () => {
  it('is written on the row before anything is uploaded', async () => {
    const t = start([OK], true);
    expect(await t.started).toBe('a1');
    expect(t.rows()).toEqual([{ ...ROW, with_staff_papers: true }]);
  });

  it('leaves the row of a night without papers as it always was', async () => {
    const t = start([OK], false);
    expect(await t.started).toBe('a1');
    expect(t.rows()).toEqual([ROW]);
  });

  it.each(['PGRST204', '42703'])(
    'starts the archive all the same while the column is not there yet (%s)',
    async (code) => {
      const t = start([refused(code), OK], true);
      expect(await t.started).toBe('a1');
      expect(t.rows()).toEqual([{ ...ROW, with_staff_papers: true }, ROW]);
    },
  );

  it('says any other refusal, and asks once', async () => {
    const t = start([refused('23505'), OK], true);
    await expect(t.started).rejects.toThrow('drive backup archive start failed: no');
    expect(t.rows()).toHaveLength(1);
  });
});
