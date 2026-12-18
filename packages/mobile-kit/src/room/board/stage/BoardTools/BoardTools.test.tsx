import { aStroke } from '@ab/shared/testing';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { aPhoneBoard } from '../../testing/phone-board.fixture';
import { BoardTools } from './BoardTools';

const B = t.classroom.board;
const colour = (pen: keyof typeof B.colors) => B.color.replace('{name}', B.colors[pen]);

test('the teacher gets five pen colours, the eraser, undo, clear and close', async () => {
  await render(<BoardTools phone={aPhoneBoard()} />);
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  expect(screen.getByRole('radio', { name: colour('ink') })).toBeChecked();
  for (const name of [B.undo, B.clear, B.close])
    expect(screen.getByRole('button', { name })).toBeTruthy();
});

test('picking a colour, the eraser, undo, clear and close reach the board', async () => {
  const phone = aPhoneBoard({
    board: { open: true, strokes: [aStroke().id('mine').by('t').build()] },
  });
  const { store } = phone.board;
  await render(<BoardTools phone={phone} />);
  await fireEvent.press(screen.getByRole('radio', { name: colour('cinnabar') }));
  expect(store.view.getState().color).toBe('cinnabar');
  await fireEvent.press(screen.getByRole('radio', { name: B.eraser }));
  expect(store.view.getState().tool).toBe('eraser');
  await fireEvent.press(screen.getByRole('button', { name: B.undo }));
  expect(store.view.getState().board.strokes).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: B.close }));
  expect(store.view.getState().board.open).toBe(false);
});

test('an allowed student draws and undoes, but neither clears nor closes', async () => {
  const me = { identity: 'g', role: 'guest' as const };
  await render(<BoardTools phone={aPhoneBoard({ me, board: { studentsCanDraw: true } })} />);
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  expect(screen.getByRole('button', { name: B.undo })).toBeTruthy();
  expect(screen.queryByRole('button', { name: B.clear })).toBeNull();
  expect(screen.queryByRole('button', { name: B.close })).toBeNull();
});

test('a guardian not allowed sees the board is for viewing only', async () => {
  const me = { identity: 'p', role: 'guardian' as const };
  await render(<BoardTools phone={aPhoneBoard({ me })} />);
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  expect(screen.getByText(B.readOnly)).toBeTruthy();
});
