import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { labelOf } from '@/ops/values/lib/value-text';
import { mockCall } from '@ab/testing/mock-call';
import { openRow, serveValues } from './sheet.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
  serveValues(mockApi);
});

test('D22: shortening a retention asks to type the days; the box comes before its «احفظ»', async () => {
  const label = labelOf('activity_retention_days');
  const sheet = await openRow(label, 'retention');
  await fireEvent.changeText(within(sheet).getByLabelText(label), '30');
  await fireEvent.press(within(sheet).getByRole('button', { name: t.config.custom.save }));
  const box = within(sheet).getByLabelText(t.mobileValues.typedLabel);
  const confirm = within(sheet).getByRole('button', { name: t.common.save });
  // Tree (= reading) order, depth-first.
  const order: unknown[] = [];
  const visit = (n: { children?: readonly unknown[] }) => {
    if (n === box || n === confirm) order.push(n);
    for (const c of n.children ?? []) if (typeof c === 'object' && c !== null) visit(c);
  };
  visit(sheet);
  expect(order).toEqual([box, confirm]);
  expect(mockApi.writes()).toHaveLength(0);
});

test('D22: lengthening a retention saves without typing', async () => {
  const label = labelOf('activity_retention_days');
  const sheet = await openRow(label, 'retention');
  await fireEvent.changeText(within(sheet).getByLabelText(label), '365');
  await fireEvent.press(within(sheet).getByRole('button', { name: t.config.custom.save }));
  expect(screen.queryByLabelText(t.mobileValues.typedLabel)).toBeNull();
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { activityRetentionDays: 365 },
    }),
  );
});
