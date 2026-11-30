import { pathKey } from '@ab/mobile-kit';
import { SETTING_DEFAULTS } from '@ab/settings';
import { renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useRenewalThreshold } from './queries';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

async function threshold(answer: unknown) {
  mockApi.reset('read');
  mockApi.onRead(() => answer);
  const client = createTestQueryClient();
  const { result } = await renderHook(() => useRenewalThreshold(), {
    wrapper: queryWrapper(client),
  });
  await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
  return { client, result };
}

test('reads the renewal threshold of GET /settings under its path key', async () => {
  const settings = { ...SETTING_DEFAULTS, renewal_alert_remaining: 3 };
  const { client, result } = await threshold(settings);
  await waitFor(() => expect(result.current).toBe(3));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/settings' }),
  );
  expect(client.getQueryData(pathKey('/settings'))).toEqual(settings);
});

test('settings outside the shared schema give no threshold', async () => {
  const { client, result } = await threshold({ renewal_alert_remaining: 3 });
  await waitFor(() => expect(client.getQueryState(pathKey('/settings'))?.status).toBe('error'));
  expect(result.current).toBeUndefined();
});
