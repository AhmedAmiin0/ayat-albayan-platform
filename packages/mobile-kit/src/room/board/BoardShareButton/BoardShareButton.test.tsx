import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { aPhoneBoard } from '../testing/phone-board.fixture';
import { BoardShareButton } from './BoardShareButton';

const B = t.classroom.board;

test('the staff open the board for everyone', async () => {
  const phone = aPhoneBoard();
  await render(<BoardShareButton phone={phone} />);
  await fireEvent.press(screen.getByRole('button', { name: B.shareOn }));
  expect(phone.board.store.view.getState().board.open).toBe(true);
});

test('an open board has no second close: its tools close it', async () => {
  await render(<BoardShareButton phone={aPhoneBoard({ board: { open: true } })} />);
  expect(screen.queryByRole('button')).toBeNull();
});

test('no button for the family side, nor with the switch off', async () => {
  await render(<BoardShareButton phone={aPhoneBoard({ me: { identity: 'g', role: 'guest' } })} />);
  expect(screen.queryByRole('button')).toBeNull();
  await render(<BoardShareButton phone={aPhoneBoard({ enabled: false })} />);
  expect(screen.queryByRole('button')).toBeNull();
});
