import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { configEntryCalls } from '..';

const ENTRY = {
  key: 'upload_max_mb',
  module: 'uploads',
  group: 'uploads',
  type: 'int',
  bounds: { min: 1 },
  value: 4,
  defaultValue: 10,
  stored: true,
  description: null,
  descriptionSeed: null,
  descriptionEdited: false,
  hintKey: null,
  labelKey: 'settings.label.upload',
  public: true,
  version: 7,
  updatedAt: '2026-10-23T10:00:00+00:00',
  updatedByName: null,
  ownedBy: null,
  confirm: null,
  retired: false,
};

describe('config entry calls', () => {
  it('reads every row on the path of today', async () => {
    const api = answeringCall({ entries: [ENTRY] });
    await expect(configEntryCalls(api.call).list()).resolves.toEqual({ entries: [ENTRY] });
    expect(api.reads()).toEqual([{ method: 'GET', path: '/config/entries' }]);
  });

  it('saves a value and a description by key', async () => {
    const api = answeringCall({ entry: ENTRY });
    const calls = configEntryCalls(api.call);
    const body = { value: 4, expectedVersion: 7 };
    await expect(calls.patch({ key: 'upload_max_mb', body })).resolves.toEqual({ entry: ENTRY });
    await calls.describe({ key: 'upload_max_mb', text: null });
    const path = '/config/entries/upload_max_mb';
    expect(api.writes()).toEqual([
      { method: 'PATCH', path, body },
      { method: 'PUT', path: `${path}/description`, body: { text: null } },
    ]);
  });

  it('refuses an answer outside the shared schema', async () => {
    const api = answeringCall({ entries: [{ ...ENTRY, version: -1 }] });
    await expect(configEntryCalls(api.call).list()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
