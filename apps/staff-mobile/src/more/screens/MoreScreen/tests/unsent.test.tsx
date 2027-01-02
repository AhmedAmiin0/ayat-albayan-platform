import { useUnsentMark } from '@ab/client-core';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { signOutDevice, t } from '@ab/mobile-kit';
import { MoreScreen } from '@/more/screens/MoreScreen/MoreScreen';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/session/sign-out', () => ({
  signOutDevice: jest.fn(async () => undefined),
}));

const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const words = t.reports.signOut;

/** A report form that stays open under the other tab. */
function OpenForm() {
  useUnsentMark('r-1', true);
  return null;
}

test('a typed correction that was not sent: signing out asks first', async () => {
  await render(
    <>
      <OpenForm />
      <MoreScreen />
    </>,
  );
  await fireEvent.press(screen.getByRole('button', { name: t.auth.logout }));
  expect(signOutDevice).not.toHaveBeenCalled();
  const [title, body, buttons] = ask.mock.calls[0] ?? [];
  expect([title, body]).toEqual([words.title, words.body]);
  expect(buttons?.map((b) => b.text)).toEqual([t.auth.logout, words.stay]);
  await act(async () => buttons?.[1]?.onPress?.());
  expect(signOutDevice).not.toHaveBeenCalled();
  await act(async () => buttons?.[0]?.onPress?.());
  expect(signOutDevice).toHaveBeenCalledTimes(1);
});
