import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { useWordSlide } from '@ab/web-kit/classroom/room/slide';

// Test data only: two lines of words 40 px wide and 30 px high with 10 px gaps, laid out by the
// fake hit test.

const LINES = [
  ['a', 'b', 'c', 'd'],
  ['e', 'f', 'g', 'h'],
];
const WORDS = LINES.flat();
const PITCH = 50;
const WIDTH = 40;
const ROW = 40;
const HEIGHT = 30;

const wordAt = (x: number, y: number): string | undefined =>
  x % PITCH < WIDTH && y % ROW < HEIGHT
    ? LINES[Math.floor(y / ROW)]?.[Math.floor(x / PITCH)]
    : undefined;

/** jsdom draws nothing, so the hit test is answered by the words' places. */
export function layOut(): void {
  document.elementFromPoint = (x, y) => {
    const key = wordAt(x, y);
    return key === undefined
      ? screen.getByTestId('line')
      : (screen.getByTestId('line').querySelector(`[data-key="${key}"]`) ?? null);
  };
}

const lineOf = (key: string): number => LINES.findIndex((line) => line.includes(key));

export const middleOf = (key: string): number =>
  (LINES[lineOf(key)]?.indexOf(key) ?? 0) * PITCH + WIDTH / 2;

/** The height of a word's line, for a finger that also moves up or down. */
export const heightOf = (key: string): number => lineOf(key) * ROW + HEIGHT / 2;

interface LineProps {
  on: boolean;
  page: number;
  slide: (key: string) => void;
  end: () => void;
  tap: (key: string) => void;
}

function Line({ tap, ...input }: LineProps) {
  const slide = useWordSlide({ ...input, attribute: 'data-key' });
  return (
    <div data-testid="line" {...slide}>
      {WORDS.map((key) => (
        <button key={key} type="button" data-key={key} onClick={() => tap(key)}>
          {key}
        </button>
      ))}
    </div>
  );
}

const PRIMARY = {
  pointerId: 1,
  isPrimary: true,
  button: 0,
  buttons: 1,
  pointerType: 'touch',
  clientY: HEIGHT / 2,
};

export function aLine(first: Partial<Pick<LineProps, 'on' | 'page'>> = {}) {
  layOut();
  const capture = vi.fn();
  Element.prototype.setPointerCapture = capture;
  const spies = { slide: vi.fn(), end: vi.fn(), tap: vi.fn() };
  const props = { on: true, page: 1, ...spies, ...first };
  const view = render(<Line {...props} />);
  const line = () => screen.getByTestId('line');
  const button = (key: string) => screen.getByRole('button', { name: key });
  return {
    ...spies,
    capture,
    line,
    crossed: () => spies.slide.mock.calls.map(([key]: string[]) => key),
    leave: () => view.unmount(),
    turnTo: (page: number) => view.rerender(<Line {...props} page={page} />),
    down: (key: string, over: object = {}) =>
      fireEvent.pointerDown(button(key), {
        ...PRIMARY,
        clientX: middleOf(key),
        clientY: heightOf(key),
        ...over,
      }),
    moveTo: (x: number, over: object = {}) =>
      fireEvent.pointerMove(line(), { ...PRIMARY, clientX: x, ...over }),
    up: (over: object = {}) => fireEvent.pointerUp(line(), { ...PRIMARY, buttons: 0, ...over }),
    cancel: () => fireEvent.pointerCancel(line(), PRIMARY),
    click: (key: string) => fireEvent.click(button(key)),
  };
}
