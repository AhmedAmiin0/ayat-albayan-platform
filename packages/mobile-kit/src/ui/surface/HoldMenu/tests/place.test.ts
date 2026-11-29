import { holdColumn, holdTop } from '../hold-menu.helpers';

const WINDOW = 800;

test('no touch point: centred (null top), as for a screen reader', () => {
  expect(holdTop({ at: null, height: 300, windowHeight: WINDOW, lead: true })).toBeNull();
  expect(holdColumn(null, 'start')).toMatchObject({ flex: 1, justifyContent: 'center' });
});

test('the preview lands on the held element: the reaction row sits above its top', () => {
  expect(holdTop({ at: 300, height: 300, windowHeight: WINDOW, lead: true })).toBe(236);
  expect(holdTop({ at: 300, height: 300, windowHeight: WINDOW, lead: false })).toBe(300);
});

test('a bubble near the top is pushed down under the status bar', () => {
  expect(holdTop({ at: 20, height: 300, windowHeight: WINDOW, lead: true })).toBe(48);
});

test('a bubble low on the screen is lifted so the whole menu stays on screen', () => {
  expect(holdTop({ at: 700, height: 300, windowHeight: WINDOW, lead: true })).toBe(452);
});

test('a column taller than the window starts at the top edge', () => {
  expect(holdTop({ at: 400, height: 900, windowHeight: WINDOW, lead: false })).toBe(48);
});

test.each([
  ['start', 'flex-start'],
  ['end', 'flex-end'],
] as const)(
  '%s side: the column lines up with that edge, mirrored by the layout',
  (side, align) => {
    expect(holdColumn(120, side)).toMatchObject({
      position: 'absolute',
      top: 120,
      alignItems: align,
    });
    expect(holdColumn(120, side)).toMatchObject({ start: 0, end: 0 });
  },
);
