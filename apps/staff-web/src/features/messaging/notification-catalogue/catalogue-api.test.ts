import { catalogueViews } from '@ab/shared';
import { SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalogueQuery } from './catalogue-api';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const entries = catalogueViews({
  settings: SETTING_DEFAULTS,
  gateReason: null,
  templates: new Map(),
});
const read = (version: number) => new QueryClient().query(catalogueQuery(version));

afterEach(() => mockApi.reset('read'));

describe('catalogueQuery', () => {
  it('reads GET /admin/notifications and answers the catalogue', async () => {
    mockApi.onRead(() => ({ entries, lines: [] }));
    await expect(read(1)).resolves.toEqual({ entries, lines: [] });
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/admin/notifications' });
  });

  it('fails the read when a row does not fit the catalogue schema', async () => {
    mockApi.onRead(() => ({ entries: [{ ...entries[0], state: 'maybe' }], lines: [] }));
    await expect(read(2)).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});
