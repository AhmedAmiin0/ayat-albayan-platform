import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { tile } from '../../../state/room-test-kit';
import type { RoomBookPerm } from '../../host-types';
import { fakeHostPanel } from '../../host-test-kit';
import { PersonRow } from '../PersonRow';

const B = t.bookRoom;
const permOf = (over: Partial<RoomBookPerm> = {}): RoomBookPerm => ({
  on: false,
  set: jest.fn(),
  group: false,
  ...over,
});
const row = (person = tile(), bookPerm: RoomBookPerm | null = permOf()) =>
  render(<PersonRow person={person} panel={fakeHostPanel()} presence={[]} bookPerm={bookPerm} />);

test('a guest row and a guardian row show «التظليل على الصفحة» in its state', async () => {
  await row(tile({ role: 'guest' }), permOf({ on: true }));
  expect(screen.getByLabelText(B.perm).props.value).toBe(true);
  await row(tile({ role: 'guardian', identity: 'guardian-1' }));
  expect(screen.getByLabelText(B.perm).props.value).toBe(false);
});

test('a staff row never shows it', async () => {
  await row(tile({ role: 'teacher' }));
  expect(screen.queryByLabelText(B.perm)).toBeNull();
  await row(tile({ role: 'admin' }));
  expect(screen.queryByLabelText(B.perm)).toBeNull();
});

test('no book open (null or absent): no switch', async () => {
  await row(tile(), null);
  expect(screen.queryByLabelText(B.perm)).toBeNull();
  await render(<PersonRow person={tile()} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.queryByLabelText(B.perm)).toBeNull();
});

test('flipping it hands the new state to the lesson switch', async () => {
  const perm = permOf();
  await row(tile(), perm);
  await fireEvent(screen.getByLabelText(B.perm), 'valueChange', true);
  expect(perm.set).toHaveBeenCalledWith(true);
});

test('a group lesson says «لكل الطلاب»; one student needs no hint', async () => {
  await row(tile(), permOf({ group: true }));
  expect(screen.getByText(B.permAll)).toBeTruthy();
  await row(tile(), permOf());
  expect(screen.queryByText(B.permAll)).toBeNull();
});

test('a meeting has guests, not students: «لكل الضيوف»', async () => {
  await row(tile(), permOf({ group: true, meeting: true }));
  expect(screen.getByText(B.permAllMeeting)).toBeTruthy();
  expect(screen.queryByText(B.permAll)).toBeNull();
});
