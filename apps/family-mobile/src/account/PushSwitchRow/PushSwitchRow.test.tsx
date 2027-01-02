import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { focusManager } from '@tanstack/react-query';
import { Linking } from 'react-native';
import { t, PUSH_OPT_OUT_KEY } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { PushSwitchRow } from './PushSwitchRow';

const mockRegister = jest.fn(async (_words: unknown) => undefined);
const mockUnregister = jest.fn(async () => undefined);
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: (words: unknown) => mockRegister(words),
  unregisterPush: () => mockUnregister(),
}));
const mockPhone = jest.fn(async () => ({ granted: true }));
jest.mock('expo-notifications', () => ({ getPermissionsAsync: () => mockPhone() }));

const S = t.familyApp.settings;
beforeEach(async () => {
  jest.clearAllMocks();
  mockPhone.mockResolvedValue({ granted: true });
  await AsyncStorage.clear();
});

const show = () => renderWithQuery(<PushSwitchRow hint="hint" />, freshQueryClient());
const pushSwitch = () => screen.getByLabelText(t.familyApp.settings.notifications);

test('the hint under the switch; the switch waits for the saved choice', async () => {
  await show();
  expect(screen.getByText('hint')).toBeTruthy();
  await waitFor(() => expect(pushSwitch().props.value).toBe(true));
  expect(pushSwitch().props.disabled).toBe(false);
});

test('a phone that opted out shows the switch off; on registers it again', async () => {
  await AsyncStorage.setItem(PUSH_OPT_OUT_KEY, '1');
  await show();
  await waitFor(() => expect(pushSwitch().props.value).toBe(false));
  await fireEvent(pushSwitch(), 'valueChange', true);
  await waitFor(() => expect(mockRegister).toHaveBeenCalledWith(t.familyApp.push));
  await waitFor(() => expect(pushSwitch().props.value).toBe(true));
});

const settingsButton = () => screen.queryByRole('button', { name: S.openPhoneSettings });

test('refused in the phone: the row says so and opens its settings; switched off, it is quiet', async () => {
  const opened = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  mockPhone.mockResolvedValue({ granted: false });
  await show();
  expect(await screen.findByText(S.notificationsBlocked)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: S.openPhoneSettings }));
  expect(opened).toHaveBeenCalledTimes(1);
  await fireEvent(pushSwitch(), 'valueChange', false);
  await waitFor(() => expect(settingsButton()).toBeNull());
  expect(screen.queryByText(S.notificationsBlocked)).toBeNull();
});

test('allowed in the settings meanwhile: back in the app, this phone registers at once', async () => {
  mockPhone.mockResolvedValue({ granted: false });
  await show();
  expect(await screen.findByText(S.notificationsBlocked)).toBeTruthy();
  expect(mockRegister).not.toHaveBeenCalled();
  mockPhone.mockResolvedValue({ granted: true });
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(settingsButton()).toBeNull());
  expect(mockRegister).toHaveBeenCalledTimes(1);
});

test('switched on and refused at the system’s question: the row says so', async () => {
  await AsyncStorage.setItem(PUSH_OPT_OUT_KEY, '1');
  await show();
  await waitFor(() => expect(pushSwitch().props.value).toBe(false));
  mockPhone.mockResolvedValue({ granted: false });
  await fireEvent(pushSwitch(), 'valueChange', true);
  expect(await screen.findByText(S.notificationsBlocked)).toBeTruthy();
});

test('a phone that cannot say: no warning', async () => {
  mockPhone.mockRejectedValue(new Error('no native module'));
  await show();
  await waitFor(() => expect(pushSwitch().props.value).toBe(true));
  await waitFor(() => expect(mockPhone).toHaveBeenCalled());
  expect(screen.queryByText(S.notificationsBlocked)).toBeNull();
});
