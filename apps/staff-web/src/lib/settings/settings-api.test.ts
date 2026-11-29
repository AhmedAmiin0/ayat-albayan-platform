import { PUBLIC_CONFIG_QUERY_KEY, SETTING_DEFAULTS } from '@ab/settings';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG_QUERY_KEYS } from './query-keys';
import { settingsQuery, updateSettings } from './settings-api';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('CONFIG_QUERY_KEYS (the legacy key values, unchanged)', () => {
  it('names every settings-family key with its literal value', () => {
    expect(CONFIG_QUERY_KEYS).toEqual({
      settings: ['settings'],
      publicConfig: ['settings', 'public'],
      integrations: ['settings', 'integrations'],
      settingsMeta: ['config', 'meta'],
      customConfig: ['config', 'custom'],
      entries: ['config', 'entries'],
    });
    expect(CONFIG_QUERY_KEYS.publicConfig).toBe(PUBLIC_CONFIG_QUERY_KEY);
  });
});

describe('settings data access', () => {
  it('settingsQuery reads GET /settings under [settings]', async () => {
    mockApi.onRead(() => SETTING_DEFAULTS);
    expect(settingsQuery.queryKey).toEqual(['settings']);
    const queryFn = settingsQuery.queryFn;
    if (typeof queryFn !== 'function') throw new Error('no queryFn');
    await expect(Promise.resolve(queryFn({} as never))).resolves.toEqual(SETTING_DEFAULTS);
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings' });
  });

  it('settingsQuery refuses settings outside the shared schema', async () => {
    mockApi.onRead(() => ({ ...SETTING_DEFAULTS, reminder_minutes_before: 1 }));
    const queryFn = settingsQuery.queryFn;
    if (typeof queryFn !== 'function') throw new Error('no queryFn');
    await expect(Promise.resolve(queryFn({} as never))).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });

  it('updateSettings sends PATCH /settings with the body as given', async () => {
    const answer = { ...SETTING_DEFAULTS, saved: ['sales_auto_assign'], moved: [], invalid: [] };
    mockApi.onWrite(() => answer);
    await expect(updateSettings({ salesAutoAssign: true })).resolves.toEqual(answer);
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { salesAutoAssign: true },
    });
  });
});
