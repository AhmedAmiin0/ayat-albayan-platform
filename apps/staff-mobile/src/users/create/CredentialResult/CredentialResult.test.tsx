import type { IssuedCredential } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';
import { t } from '@ab/mobile-kit';
import { mockClipboard } from '@/test/native-mocks';
import { CredentialResult } from './CredentialResult';

const R = t.users.result;
const SECRET = 'Gen-7Kp-x1';
const password: IssuedCredential = { kind: 'password', value: SECRET };
const noModule = () => {
  throw new Error('no native module');
};
const show = (credential: IssuedCredential | null) =>
  render(<CredentialResult title={R.createdTitle} credential={credential} onClose={jest.fn()} />);
const copy = () => fireEvent.press(screen.getByRole('button', { name: R.copy }));

let setString: jest.Mock;
let share: jest.SpyInstance;
beforeEach(() => {
  setString = mockClipboard();
  share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
});
afterEach(() => jest.restoreAllMocks());

test('copy puts exactly the password on the clipboard and says so', async () => {
  await show(password);
  expect(screen.queryByText(R.copied)).toBeNull();
  await copy();
  expect(setString.mock.calls).toEqual([[SECRET]]);
  expect(await screen.findByRole('alert', { name: R.copied })).toBeTruthy();
  expect(share).not.toHaveBeenCalled();
});

test('no clipboard: the share sheet opens, and nothing claims a copy', async () => {
  setString.mockImplementation(noModule);
  await show(password);
  await copy();
  expect(share).toHaveBeenCalledWith({ message: SECRET });
  expect(screen.queryByText(R.copied)).toBeNull();
});

test('neither works: it says so, and the text can still be selected', async () => {
  setString.mockImplementation(noModule);
  share.mockRejectedValue(new Error('no sheet'));
  await show(password);
  await copy();
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(screen.getByTestId('issued-credential').props.selectable).toBe(true);
});

test('sharing after a failed copy takes the error away', async () => {
  setString.mockImplementation(noModule);
  share.mockRejectedValueOnce(new Error('no sheet'));
  await show(password);
  await copy();
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobileUsers.share }));
  expect(screen.queryByText(t.common.error)).toBeNull();
});

test('share stays beside copy', async () => {
  await show(password);
  await fireEvent.press(screen.getByRole('button', { name: t.mobileUsers.share }));
  expect(share).toHaveBeenCalledWith({ message: SECRET });
  expect(setString).not.toHaveBeenCalled();
});

test('a password the admin typed is not shown, so there is nothing to copy', async () => {
  await show(null);
  expect(screen.getByText(R.setDone)).toBeTruthy();
  expect(screen.queryByRole('button', { name: R.copy })).toBeNull();
});
