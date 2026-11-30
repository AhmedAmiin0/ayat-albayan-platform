import { screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { PATH, press, RESULT, show, stateOf, SUB } from './test-util';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const e = t.salesMoney.usedBeforeEdit;
const m = t.salesMoney;
const saveButton = () => screen.getByRole('button', { name: e.save });

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => stateOf());
  mockApi.reset('write');
  mockApi.onWrite(() => RESULT);
});

test('starts at the stored number, stops at the server max; «حفظ» disabled while unchanged', async () => {
  await show();
  await press(e.action);
  expect(await screen.findByLabelText(`${m.usedBefore}: 1`)).toBeTruthy();
  expect(saveButton().props.accessibilityState.disabled).toBe(true);
  for (let i = 0; i < 8; i += 1) await press(m.usedBeforeMore);
  expect(screen.getByLabelText(`${m.usedBefore}: 5`)).toBeTruthy();
  expect(saveButton().props.accessibilityState.disabled).toBe(false);
});

test('a save sends the number, closes and says «saved»', async () => {
  await show();
  await press(e.action);
  await screen.findByLabelText(`${m.usedBefore}: 1`);
  await press(m.usedBeforeMore);
  await press(e.save);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: PATH,
      body: { lessonsUsedBefore: 2 },
    }),
  );
  expect(await screen.findByText(e.saved)).toBeTruthy();
  expect(screen.queryByTestId('used-before-editor')).toBeNull();
});

test('a future start, stored 2 and max 0: starts at 0 and saves 0', async () => {
  mockApi.onRead(() => stateOf({ lessons_used_before: 2, max: 0 }));
  await show({ ...SUB, starts_on: '2999-01-01', lessons_used_before: 2 });
  await press(e.action);
  expect(await screen.findByLabelText(`${m.usedBefore}: 0`)).toBeTruthy();
  await press(e.save);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: PATH,
      body: { lessonsUsedBefore: 0 },
    }),
  );
});

test('a 409 from the save: its words, the editor stays open', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'used_before_changed' })));
  await show();
  await press(e.action);
  await screen.findByLabelText(`${m.usedBefore}: 1`);
  await press(m.usedBeforeLess);
  await press(e.save);
  expect(await screen.findByText(e.errors.used_before_changed)).toBeTruthy();
  expect(screen.getByTestId('used-before-editor')).toBeTruthy();
});

test('an unknown failure: the generic line', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('offline')));
  await show();
  await press(e.action);
  await screen.findByLabelText(`${m.usedBefore}: 1`);
  await press(m.usedBeforeLess);
  await press(e.save);
  expect(await screen.findByText(e.errors.generic)).toBeTruthy();
});
