import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { tile } from '../../../state/room-test-kit';
import type { RoomBookPerm } from '../../host-types';
import { fakeHostPanel } from '../../host-test-kit';
import { ParticipantsPanel } from '../ParticipantsPanel';

const B = t.bookRoom;
const PEOPLE = [
  tile({ key: 't:camera', identity: 'teacher-1', role: 'teacher', name: 'Abrar', local: true }),
  tile({ key: 'g1:camera', identity: 'guest-1', role: 'guest' }),
  tile({ key: 'g2:camera', identity: 'guardian-1', role: 'guardian', name: 'Umm Ali' }),
];

const show = (bookPerm?: RoomBookPerm | null) =>
  render(
    <ParticipantsPanel
      open
      panel={fakeHostPanel({ people: PEOPLE })}
      onClose={jest.fn()}
      presence={[]}
      onBrowser={null}
      bookPerm={bookPerm}
      board={null}
    />,
  );

test('one lesson switch on each family row, all in the same state, none on the teacher', async () => {
  const perm: RoomBookPerm = { on: true, set: jest.fn(), group: true };
  await show(perm);
  const switches = screen.getAllByLabelText(B.perm);
  expect(switches.map((x) => x.props.value)).toEqual([true, true]);
  expect(screen.getAllByText(B.permAll)).toHaveLength(2);
  const guardian = within(screen.getByTestId('room-person-guardian-1'));
  await fireEvent(guardian.getByLabelText(B.perm), 'valueChange', false);
  expect(perm.set).toHaveBeenCalledWith(false);
});

test('without the prop (no book, not a leader, the family app) no row has it', async () => {
  await show();
  expect(screen.queryAllByLabelText(B.perm)).toHaveLength(0);
  await show(null);
  expect(screen.queryAllByLabelText(B.perm)).toHaveLength(0);
});
