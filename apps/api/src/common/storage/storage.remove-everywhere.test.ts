import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import type { MinioEnv } from '@/config/env/env.storage';
import { StorageService } from './storage.service';
import { fakeS3 } from './store/s3.fakes';
import { StoreSource } from './store/store-source';

const MINIO: MinioEnv = {
  ...{ endpoint: 'http://m:9000', publicUrl: 'https://f.example.com', region: 'us-east-1' },
  ...{ bucketPrefix: '', accessKey: 'k', secretKey: 's' },
};
const KEY = 'ab-staff-papers/m1/a.pdf';
const OTHER = 'ab-staff-papers/m1/b.pdf';
const FILE = { body: new Uint8Array([1, 2, 3]), type: 'application/pdf' };
const PATHS = [['m1/a.pdf'], ['minio:m1/a.pdf']] as const;

/** The same two files in both stores, as the bulk copy leaves them. */
function setup(minioEnv: MinioEnv | null = MINIO) {
  const [supabase, minio] = [fakeS3(), fakeS3()];
  for (const { objects } of [supabase, minio])
    for (const key of [KEY, OTHER]) objects.set(key, FILE);
  const source = new StoreSource({
    supabase: supabase.store,
    config: () => ({ driver: 'supabase', minio: minioEnv, recordings: false, driveBackup: false }),
    minio: () => minio.store,
  });
  const storage = new StorageService({} as Db, source);
  const remove = (path: string) => storage.removeEverywhere({ bucket: 'staff-papers', path });
  const left = () => [supabase, minio].map(({ objects }) => [...objects.keys()]);
  return { supabase, minio, remove, left };
}

const down = () => {
  throw new Error('down');
};

describe('StorageService.removeEverywhere: a file nobody may find again', () => {
  it.each(PATHS)('%s is gone from both stores, and nothing else is', async (path) => {
    const t = setup();
    await t.remove(path);
    expect(t.left()).toEqual([[OTHER], [OTHER]]);
  });

  it.each(PATHS)('%s is not confirmed while either store fails', async (path) => {
    for (const broken of ['supabase', 'minio'] as const) {
      const t = setup();
      t[broken].objects.delete = down;
      await expect(t.remove(path)).rejects.toThrow('storage remove failed');
    }
  });

  it.each([
    ['m1/a.pdf', 'supabase', 'minio'],
    ['minio:m1/a.pdf', 'minio', 'supabase'],
  ] as const)('%s keeps its own file while its copy stays', async (path, named, copy) => {
    const t = setup();
    const { delete: works } = t[copy].objects;
    t[copy].objects.delete = down;
    await expect(t.remove(path)).rejects.toThrow('storage remove failed');
    expect([...t[named].objects.keys()]).toEqual([KEY, OTHER]);
    t[copy].objects.delete = works;
    await t.remove(path);
    expect(t.left()).toEqual([[OTHER], [OTHER]]);
  });

  it('asks only the store that is there while MinIO is not set up', async () => {
    const t = setup(null);
    await t.remove('m1/a.pdf');
    expect(t.left()).toEqual([[OTHER], [KEY, OTHER]]);
    expect(t.minio.sent).toEqual([]);
  });

  it('is not confirmed for a file in a MinIO that is no longer set up', async () => {
    const t = setup(null);
    await expect(t.remove('minio:m1/a.pdf')).rejects.toThrow('storage_not_configured');
  });

  it('a file that is not there is gone', async () => {
    const t = setup();
    await t.remove('m1/none.pdf');
    expect(t.left()).toEqual([
      [KEY, OTHER],
      [KEY, OTHER],
    ]);
  });
});
