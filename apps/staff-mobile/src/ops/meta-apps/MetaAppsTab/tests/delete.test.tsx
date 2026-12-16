import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { aMetaApp, SECOND_APP_ID } from '@/ops/meta-apps/meta-apps-fixtures';
import { renderTab } from './meta-apps-tab.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const a = t.metaApps.actions;
const APP = aMetaApp({ linked_numbers: 0 });
const LINKED = aMetaApp({ id: SECOND_APP_ID, label: 'Linked app', linked_numbers: 2 });

beforeEach(async () => {
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', [APP, LINKED]);
  await renderTab();
  await fireEvent.press(await screen.findByRole('button', { name: `${a.delete} — ${APP.label}` }));
});

test('«حذف» asks first, then deletes the app', async () => {
  mockApi.answer('DELETE', `/admin/meta-apps/${APP.id}`, undefined);
  expect(screen.getByText(a.deleteConfirm)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: a.delete }));
  expect(mockApi.writes()).toEqual([{ method: 'DELETE', path: `/admin/meta-apps/${APP.id}` }]);
  expect(screen.queryByText(t.metaApps.errors.generic)).toBeNull();
});

test('an app numbers still use cannot be deleted, and says why under the button', async () => {
  const button = screen.getByRole('button', { name: `${a.delete} — ${LINKED.label}` });
  expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  expect(screen.getAllByText(t.metaApps.errors.meta_app_in_use)).toHaveLength(1);
});

test('a failed delete says the delete failed, not a save', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('down')));
  await fireEvent.press(screen.getByRole('button', { name: a.delete }));
  expect(await screen.findByText(t.metaApps.errors.deleteFailed)).toBeTruthy();
});

test('a 409 (a number linked meanwhile) is refused in words', async () => {
  mockApi.onWrite(() =>
    Promise.reject(new ApiError(409, { code: 'meta_app_in_use', message: 'in use' })),
  );
  await fireEvent.press(screen.getByRole('button', { name: a.delete }));
  // One line is the linked app's hint; the other is this refusal.
  await waitFor(() =>
    expect(screen.getAllByText(t.metaApps.errors.meta_app_in_use)).toHaveLength(2),
  );
});

test('«إلغاء» keeps the app', async () => {
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.queryByText(a.deleteConfirm)).toBeNull();
  expect(mockApi.writes()).toEqual([]);
});
