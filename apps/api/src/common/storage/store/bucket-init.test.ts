import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '@/common/db/repo-paths.test-util';
import { BUCKETS } from '@/common/storage/storage.paths';

const INIT = join(REPO_ROOT, 'deploy', 'staging', 'minio', 'init.sh');

describe('the buckets MinIO makes when it starts (docs/45)', () => {
  it('are the buckets the API writes to', () => {
    const made = /^BUCKETS="([^"]+)"$/m.exec(readFileSync(INIT, 'utf8'))?.[1];
    expect(made?.split(' ').sort()).toEqual(Object.values(BUCKETS).sort());
  });
});
