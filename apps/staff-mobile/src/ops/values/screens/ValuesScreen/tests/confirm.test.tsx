import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { settings } from '@/ops/shared/fixtures';
import { groupLabel } from '@/ops/values/lib/value-groups';
import { labelOf } from '@/ops/values/lib/value-text';
import { valuesAnswer, WRITER } from '@/ops/values/testing/values-fixtures';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen/ValuesScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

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
  mockApi.clear();
  mockApi.onRead(byPath(valuesAnswer(WRITER)));
  mockApi.onWrite(() => settings);
});

const open = async (group: 'retention' | 'schedule', label: string) => {
  await renderWithQuery(<ValuesScreen />);
  await screen.findByText(labelOf('booking_horizon_weeks'));
  await fireEvent.press(
    screen.getByRole('radio', { name: new RegExp(groupLabel(group).replace(/[()]/g, '.')) }),
  );
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`«${label}»`) }));
};

test('«مدة الاحتفاظ بسجل النشاط» asks to type the number of days before it saves', async () => {
  await open('retention', labelOf('activity_retention_days'));
  await fireEvent.changeText(screen.getByLabelText(labelOf('activity_retention_days')), '30');
  await fireEvent.press(screen.getByRole('button', { name: t.config.custom.save }));
  expect(screen.getByText(t.mobileValues.typedConfirm.replace('{n}', '30'))).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.changeText(screen.getByLabelText(t.mobileValues.typedLabel), '31');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  expect(await screen.findByText(t.mobileValues.typedMismatch)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.changeText(screen.getByLabelText(t.mobileValues.typedLabel), '٣٠');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { activityRetentionDays: 30 },
    }),
  );
});

test('«كل المعلمين متاحون» asks a plain question; «إلغاء» there sends nothing', async () => {
  await open('schedule', labelOf('teachers_always_available'));
  const on = !settings.teachers_always_available;
  const m = t.mobileAdmin.settings;
  await fireEvent.press(screen.getByRole('radio', { name: on ? m.on : m.off }));
  await fireEvent.press(screen.getByRole('button', { name: t.config.custom.save }));
  expect(screen.getByText(t.mobileValues.plainConfirm)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByText(t.mobileValues.plainConfirm)).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: t.config.custom.save }));
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { teachersAlwaysAvailable: on },
    }),
  );
});

test('«الإلغاء المتأخر» can be turned on and sends the hours', async () => {
  await open('schedule', labelOf('late_cancel_hours'));
  await fireEvent.press(screen.getByRole('radio', { name: t.mobileAdmin.settings.on }));
  await fireEvent.changeText(screen.getByLabelText(labelOf('late_cancel_hours')), '12');
  await fireEvent.press(screen.getByRole('button', { name: t.config.custom.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { lateCancelHours: 12 },
    }),
  );
});
