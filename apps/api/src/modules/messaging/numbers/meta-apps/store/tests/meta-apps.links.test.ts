import { describe, expect, it, vi } from 'vitest';
import {
  MetaAppsLinks,
  type MetaAppSecretsRepo,
  type MetaAppsRepo,
} from '@/modules/messaging/numbers/meta-apps/store';
import { metaAppRow } from './meta-apps.fakes';

const OFF = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2099';

function links(apps = [metaAppRow(), metaAppRow({ id: OFF, enabled: false })]) {
  const repo = { all: vi.fn(async () => apps) } as unknown as MetaAppsRepo;
  const values = new Map([[metaAppRow().id, { access_token: 'app-token-fake' }]]);
  const read = vi.fn(async () => values);
  const secrets = { read } as unknown as MetaAppSecretsRepo;
  return { links: new MetaAppsLinks(repo, secrets), read };
}

describe('MetaAppsLinks: the enabled apps a number may read', () => {
  it('loads every enabled app with its secrets in one read; a disabled app is left out', async () => {
    const { links: l, read } = links();
    const apps = await l.load();
    expect([...apps.keys()]).toEqual([metaAppRow().id]);
    expect(apps.get(metaAppRow().id)).toEqual({
      app_id: '3000000009',
      api_version: 'v23.0',
      secrets: { access_token: 'app-token-fake' },
    });
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith([metaAppRow().id]);
  });

  it('no enabled app: no secret read at all', async () => {
    const { links: l, read } = links([]);
    expect((await l.load()).size).toBe(0);
    expect(read).not.toHaveBeenCalled();
  });
});
