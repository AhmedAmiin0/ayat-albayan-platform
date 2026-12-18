import { fireEvent, render, screen } from '@testing-library/react-native';
import type { JoinRole } from '@ab/schedule';
import { t } from '../../../../lib/i18n/i18n';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { tile } from '../../../state/room-test-kit';
import { DrawSwitch } from './DrawSwitch';

const name = t.classroom.board.drawRowOf.replace('{name}', 'Suhaila');

async function row(o: {
  role?: JoinRole;
  viewer?: JoinRole;
  studentsCanDraw?: boolean;
  allowed?: string[];
}) {
  const phone = aPhoneBoard({
    me: { identity: 't', role: o.viewer ?? 'teacher' },
    board: { studentsCanDraw: o.studentsCanDraw ?? false, allowed: o.allowed ?? [] },
  });
  const person = tile({ identity: 'g1', role: o.role ?? 'guardian' });
  await render(<DrawSwitch person={person} board={phone.board} />);
  return phone.board.store;
}

test('the teacher lets a guardian write on the board, by identity', async () => {
  const store = await row({});
  const sw = screen.getByRole('switch', { name });
  expect(sw).not.toBeChecked();
  await fireEvent(sw, 'valueChange', true);
  expect(store.view.getState().board.allowed).toEqual(['g1']);
});

test('an allowed guest shows on and is taken back', async () => {
  const store = await row({ role: 'guest', allowed: ['g1'] });
  const sw = screen.getByRole('switch', { name });
  expect(sw).toBeChecked();
  await fireEvent(sw, 'valueChange', false);
  expect(store.view.getState().board.allowed).toEqual([]);
});

test('«كل الطلاب» on: shown on, locked, and said in words', async () => {
  await row({ studentsCanDraw: true });
  expect(screen.getByRole('switch', { name }).props.disabled).toBe(true);
  expect(screen.getByText(t.classroom.board.drawAll)).toBeTruthy();
});

test('not on a staff or sales row, and never for a family viewer', async () => {
  await row({ role: 'sales' });
  await row({ role: 'assistant' });
  await row({ viewer: 'guardian' });
  expect(screen.queryByRole('switch')).toBeNull();
});
