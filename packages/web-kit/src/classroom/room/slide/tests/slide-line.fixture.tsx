import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { useWordSlide } from '@ab/web-kit/classroom/room/slide';

// Test data only: a line of words 40 px wide with 10 px gaps, laid out by the fake hit test.

const WORDS = ['a', 'b', 'c', 'd'];
const PITCH = 50;
const WIDTH = 40;

const wordAt = (x: number): string | undefined =>
  x % PITCH < WIDTH ? WORDS[Math.floor(x / PITCH)] : undefined;

/** jsdom draws nothing, so the hit test is answered by the words' places. */
export function layOut(): void {
  document.elementFromPoint = (x) => {
    const key = wordAt(x);
    return key === undefined
      ? screen.getByTestId('line')
      : (screen.getByTestId('line').querySelector(`[data-key="${key}"]`) ?? null);
  };
}

export const middleOf = (key: string): number => WORDS.indexOf(key) * PITCH + WIDTH / 2;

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

const PRIMARY = { pointerId: 1, isPrimary: true, button: 0, buttons: 1, pointerType: 'touch' };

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
    turnTo: (page: number) => view.rerender(<Line {...props} page={page} />),
    down: (key: string, over: object = {}) =>
      fireEvent.pointerDown(button(key), { ...PRIMARY, clientX: middleOf(key), ...over }),
    moveTo: (x: number, over: object = {}) =>
      fireEvent.pointerMove(line(), { ...PRIMARY, clientX: x, ...over }),
    up: (over: object = {}) => fireEvent.pointerUp(line(), { ...PRIMARY, buttons: 0, ...over }),
    cancel: () => fireEvent.pointerCancel(line(), PRIMARY),
    click: (key: string) => fireEvent.click(button(key)),
  };
}
