import { act, fireEvent, screen } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import { focusNode } from '@/core/lib/a11y-focus';
import { renderWithQuery } from '@/test/query';
import { teacherPhotos } from '@/account/staff-photo/staff-photo-api';
import { StaffPhotoControl } from '@/account/staff-photo/StaffPhotoControl/StaffPhotoControl';

jest.mock('@/core/lib/a11y-focus', () => ({ focusNode: jest.fn(() => true) }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.staffPhoto;
const focused = jest.mocked(focusNode);

const show = () =>
  renderWithQuery(<StaffPhotoControl name="هدى سالم" id="00000000-0000-4000-8000-0000000000a1" calls={teacherPhotos} photo="https://cdn/t1.jpg" invalidate={[['teachers']]} />);
/** Whether `target` (what focusNode got) is the named button: the host Pressable shares its onClick with the screen's element. */
const isButton = (name: string) => (target: unknown) =>
  screen.getByRole('button', { name }).props.onClick === (target as { props: { onClick: unknown } }).props.onClick;

beforeEach(() => {
  jest.useFakeTimers();
  focused.mockClear();
});
afterEach(() => jest.useRealTimers());

test('nothing is focused on the first render', async () => {
  await show();
  await act(() => jest.advanceTimersByTime(200));
  expect(focused).not.toHaveBeenCalled();
});

test('«حذف الصورة» moves focus to the confirm; «إلغاء» gives it back to «تغيير الصورة»', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  await act(() => jest.advanceTimersByTime(200));
  expect(isButton(s.remove)(focused.mock.calls.at(-1)?.[0])).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  await act(() => jest.advanceTimersByTime(200));
  expect(isButton(s.change)(focused.mock.calls.at(-1)?.[0])).toBe(true);
});

test('confirming the remove also gives focus back to «تغيير الصورة»', async () => {
  mockApi.onWrite(() => ({ avatar_url: null }));
  await show();
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  await act(() => jest.advanceTimersByTime(200));
  expect(isButton(s.change)(focused.mock.calls.at(-1)?.[0])).toBe(true);
});
