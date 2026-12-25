import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { StorageService } from './storage.service';
import type { ObjectStore } from './store/object-store';
import { fakeS3 } from './store/s3.fakes';
import { StoreSource } from './store/store-source';

const FILE = { bucket: 'reports', path: 's/l.pdf' } as const;
const KEY = { bucket: 'reports', key: 's/l.pdf' };

function setup() {
  const signedGet = vi.fn<ObjectStore['signedGet']>(async () => 'https://files.test/get');
  const supabase = Object.assign(fakeS3().store, { signedGet });
  const source = new StoreSource({
    supabase,
    config: () => ({ driver: 'supabase', minio: null, recordings: false, driveBackup: false }),
    minio: () => supabase,
  });
  return { signedGet, storage: new StorageService({} as Db, source) };
}

describe('StorageService.signedDownload: what a link asks of its store', () => {
  it.each([
    ['nothing more than its hour', {}, { seconds: 3600 }],
    ['the name it is saved under', { download: 'a.pdf' }, { seconds: 3600, download: 'a.pdf' }],
    ['that nobody keeps it', { seconds: 60, noStore: true }, { seconds: 60, noStore: true }],
  ])('%s', async (_label, asked, link) => {
    const { storage, signedGet } = setup();
    await storage.signedDownload({ ...FILE, ...asked });
    expect(signedGet.mock.calls).toStrictEqual([[{ ...KEY, ...link }]]);
  });
});
