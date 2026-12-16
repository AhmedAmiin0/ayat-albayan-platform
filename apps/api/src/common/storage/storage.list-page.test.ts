import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import type { StorageEnv } from '@/config/env/env.storage';
import { StorageService } from './storage.service';
import { fakeS3 } from './store/s3.fakes';
import { StoreSource } from './store/store-source';

const AT = '2026-11-01T00:00:00.000Z';
const LATER = '2026-11-05T00:00:00.000Z';
const page = (limit: number, after: string | null) =>
  ({ bucket: 'wa-media', prefix: 'price-lists/cache/', limit, after }) as const;

function onSupabase(list: ReturnType<typeof vi.fn>) {
  const from = vi.fn().mockReturnValue({ list });
  return new StorageService({ storage: { from } } as unknown as Db);
}

describe('StorageService.listPage on Supabase', () => {
  it('one folder page by offset: objects only, the newest write time of each', async () => {
    const list = vi.fn().mockResolvedValue({
      data: [
        { id: '1', name: 'a.pdf', created_at: AT, updated_at: LATER },
        { id: '2', name: 'b.pdf', created_at: AT, updated_at: null },
        { id: null, name: 'old', created_at: null, updated_at: null },
      ],
      error: null,
    });
    const got = await onSupabase(list).listPage(page(3, '6'));
    expect(list).toHaveBeenCalledWith('price-lists/cache', expect.objectContaining({ limit: 3 }));
    expect(list.mock.calls[0]?.[1]).toMatchObject({ offset: 6 });
    expect(got).toEqual({
      objects: [
        { key: 'price-lists/cache/a.pdf', modifiedAt: LATER },
        { key: 'price-lists/cache/b.pdf', modifiedAt: AT },
      ],
      next: '9',
    });
  });

  it('a short page is the last one', async () => {
    const list = vi.fn().mockResolvedValue({
      data: [{ id: '1', name: 'a.pdf', created_at: AT, updated_at: AT }],
      error: null,
    });
    expect((await onSupabase(list).listPage(page(5, null))).next).toBeNull();
    expect(list.mock.calls[0]?.[1]).toMatchObject({ offset: 0 });
  });

  it('a Storage failure throws', async () => {
    const list = vi.fn().mockResolvedValue({ data: null, error: { message: 'down' } });
    await expect(onSupabase(list).listPage(page(5, null))).rejects.toThrow('down');
  });
});

describe('StorageService.listPage after the switch to MinIO', () => {
  it('lists the active store', async () => {
    const supabase = fakeS3();
    const minio = fakeS3();
    const config: StorageEnv = {
      driver: 'minio',
      minio: {
        endpoint: 'http://m:9000',
        publicUrl: 'https://f.example.com',
        region: 'us-east-1',
        bucketPrefix: '',
        accessKey: 'k',
        secretKey: 's',
      },
      recordings: false,
      driveBackup: false,
    };
    const source = new StoreSource({
      supabase: supabase.store,
      config: () => config,
      minio: () => minio.store,
    });
    const body = new TextEncoder().encode('%PDF');
    const key = 'price-lists/cache/k.pdf';
    await minio.store.put({ bucket: 'wa-media', key, body, contentType: 'application/pdf' });
    const got = await new StorageService({} as Db, source).listPage(page(5, null));
    expect(got.objects.map((o) => o.key)).toEqual([key]);
  });
});
