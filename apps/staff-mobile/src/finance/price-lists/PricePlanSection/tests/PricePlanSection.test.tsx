import { PRICE_CHANGE_KEYS } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { PricePlanSection } from '@/finance/price-lists';
import { versionTitle } from '@/finance/price-lists/version-text';
import {
  STUDENT,
  V1_ID,
  V2_ID,
  versions,
} from '@/finance/price-lists/testing/price-versions.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.mobilePriceLists.plan;
const PLAN = `/students/${STUDENT}/price-plan`;
const plan = (pinned: { id: string; version: number } | null) => ({
  student_id: STUDENT,
  pinned,
  current: { id: V2_ID, version: 2 },
});

async function show(pinned = plan({ id: V1_ID, version: 1 }), client = createTestQueryClient()) {
  mockApi.answer('GET', PLAN, pinned);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<PricePlanSection studentId={STUDENT} />, client);
  return invalidate;
}

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/price-lists', versions);
  mockApi.onWrite(async () => plan({ id: V2_ID, version: 2 }));
});

test('shows the student’s pinned version and the current one', async () => {
  await show();
  expect(await screen.findByText(versionTitle(1))).toBeTruthy();
  expect(screen.getByText(w.pinned)).toBeTruthy();
  expect(screen.getByText(w.current)).toBeTruthy();
  expect(screen.getByText(versionTitle(2))).toBeTruthy();
});

test('a student with no package yet reads «غير مثبّت بعد»', async () => {
  await show(plan(null));
  expect(await screen.findByText(w.notPinned)).toBeTruthy();
  expect(screen.getByText(w.notPinnedHint)).toBeTruthy();
});

test('change plan: pick a version, confirm, PUT it, every price read refetches', async () => {
  const invalidate = await show();
  await fireEvent.press(await screen.findByRole('button', { name: w.change }));
  expect(screen.queryByText(w.confirm.replace('{n}', '1'))).toBeNull();
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(versionTitle(2)) }));
  expect(screen.getByText(w.confirm.replace('{n}', '2'))).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: w.confirmButton }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: PLAN,
      body: { priceListId: V2_ID },
    }),
  );
  expect(await screen.findByText(w.saved.replace('{n}', '2'))).toBeTruthy();
  for (const key of PRICE_CHANGE_KEYS) expect(invalidate).toHaveBeenCalledWith({ queryKey: key });
});

test('cancel closes the picker and sends nothing', async () => {
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: w.change }));
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(versionTitle(2)) }));
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByRole('radio', { name: new RegExp(versionTitle(2)) })).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
});

test('without pricing.manage: nothing drawn and nothing read', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['students.read'] });
  await show(undefined, client);
  expect(screen.queryByText(w.title)).toBeNull();
  expect(mockApi.reads().filter((r) => r.path === PLAN)).toHaveLength(0);
});
