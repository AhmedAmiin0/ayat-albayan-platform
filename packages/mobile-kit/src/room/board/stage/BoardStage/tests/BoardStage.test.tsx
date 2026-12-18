import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { palette } from '../../../../../theme';
import { aPhoneBoard } from '../../../testing/phone-board.fixture';
import { BoardStage } from '../BoardStage';

const record = (x: number, y: number) => ({
  touchActive: true,
  startPageX: x,
  startPageY: y,
  startTimeStamp: 1,
  currentPageX: x,
  currentPageY: y,
  currentTimeStamp: 1,
  previousPageX: x,
  previousPageY: y,
  previousTimeStamp: 1,
});
const historyAt = (x: number, y: number) => ({
  touchBank: [record(x, y)],
  numberActiveTouches: 1,
  indexOfSingleActiveTouch: 0,
  mostRecentTimeStamp: 1,
});
const TOUCHES = historyAt(0, 0);
const touch = (x: number, y: number) => ({
  nativeEvent: { locationX: x, locationY: y, touches: [], changedTouches: [] },
  touchHistory: historyAt(x, y),
});
/** react-native-svg hands a colour to native as an ARGB number. */
const argb = (hex: string) => ({ type: 0, payload: parseInt(`ff${hex.slice(1)}`, 16) });

/** A 360×600 stage: the 16:9 board is 360×202.5. */
async function stage(phone = aPhoneBoard({ board: { open: true } })) {
  await render(<BoardStage phone={phone} />);
  await fireEvent(screen.getByTestId('board-space'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } },
  });
  return phone.board.store;
}

async function drag(from: [number, number], to: [number, number]) {
  const surface = screen.getByTestId('board-surface');
  await fireEvent(surface, 'responderGrant', touch(...from));
  await fireEvent(surface, 'responderMove', touch(...to));
  await fireEvent(surface, 'responderRelease', touch(...to));
}

test('a finger stroke is stored 0–1 of the drawn board, the same spot as on the web', async () => {
  const store = await stage();
  await drag([90, 101.25], [270, 101.25]);
  expect(store.view.getState().board.strokes[0]?.pts).toEqual([0.25, 0.5, 0.75, 0.5]);
});

test('the board keeps 16:9 inside the space it is given', async () => {
  await stage();
  expect(screen.getByTestId('board-surface')).toHaveStyle({ width: 360, height: 202.5 });
});

test('a viewer who may not draw only watches, with a spoken hint that says so', async () => {
  const phone = aPhoneBoard({ me: { identity: 'g', role: 'guardian' }, board: { open: true } });
  const store = await stage(phone);
  const surface = screen.getByTestId('board-surface');
  expect(surface.props.onStartShouldSetResponder?.({ touchHistory: TOUCHES })).toBe(false);
  expect(surface.props.accessibilityHint).toBe(t.classroom.board.readOnly);
  expect(store.view.getState().board.strokes).toEqual([]);
});

test('each stroke is drawn as a path in its colour; the eraser in the paper colour', async () => {
  const phone = aPhoneBoard({ board: { open: true } });
  phone.board.board.strokes.push(
    { id: 'a', by: 't', color: 'cinnabar', width: 0.004, erase: false, pts: [0.1, 0.1] },
    { id: 'b', by: 't', color: 'ink', width: 0.03, erase: true, pts: [0.2, 0.2] },
  );
  await stage(phone);
  const paths = screen.getAllByTestId(/^board-stroke-/);
  expect(paths.map((p) => p.props.stroke)).toEqual([
    argb(palette.light.bad),
    argb(palette.light.raised),
  ]);
});
