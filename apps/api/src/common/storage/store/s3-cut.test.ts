import { once } from 'node:events';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { minioStore } from './s3-client';

const PDF = { bucket: 'reports', key: 's1/l1.pdf', contentType: 'application/pdf' } as const;

/** Takes requests and never answers. */
const silent = createServer();
afterEach(() => void silent.close());

async function silentStore() {
  silent.listen(0, '127.0.0.1');
  await once(silent, 'listening');
  const { port } = silent.address() as AddressInfo;
  const endpoint = `http://127.0.0.1:${String(port)}`;
  const keys = { accessKey: 'ayat-app', secretKey: 'not-a-real-secret' };
  const where = { endpoint, publicUrl: endpoint, region: 'us-east-1', bucketPrefix: '' };
  return minioStore({ ...where, ...keys });
}

describe('MinIO upload with a signal', () => {
  it('cut off while MinIO hangs: the call fails and the request is gone, not sent again', async () => {
    const store = await silentStore();
    const cut = new AbortController();
    const requests: IncomingMessage[] = [];
    silent.on('request', (req) => void requests.push(req));
    const asked = once(silent, 'request');
    const put = store.put({ ...PDF, body: new Uint8Array([1]), signal: cut.signal });
    const failed = expect(put).rejects.toThrow('storage upload failed: AbortError');
    await asked;
    cut.abort();
    await failed;
    await vi.waitFor(() => expect(requests.map((r) => r.destroyed)).toEqual([true]));
  });
});
