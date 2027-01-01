import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mouseOver } from '@ab/web-kit/classroom/room/slide/testing/mouse-over';
import { aLine } from './slide-line.fixture';

const BESIDE = { x: -30, y: 15 };

function aMouse() {
  const line = aLine();
  const button = (name: string) => screen.getByRole('button', { name });
  const mouse = mouseOver([['a', 'b', 'c', 'd'].map(button), ['e', 'f', 'g', 'h'].map(button)]);
  return { ...line, mouse };
}

describe('a press right after a tap is the touchpad’s own (docs/82 §5)', () => {
  it.each([0, 60, 300, 499, 500])('%s ms later at the same place it marks nothing', (ms) => {
    const { mouse, crossed, tap, end } = aMouse();
    mouse.tap();
    mouse.wait(ms);
    mouse.by(3, 2);
    mouse.down();
    mouse.to(0, 3);
    mouse.up();
    expect([crossed(), end.mock.calls]).toEqual([[], []]);
    expect(tap).toHaveBeenCalledExactlyOnceWith('a');
  });

  it('501 ms later it slides', () => {
    const { mouse, crossed } = aMouse();
    mouse.tap();
    mouse.wait(501);
    mouse.down();
    mouse.to(0, 2);
    expect(crossed()).toEqual(['a', 'b', 'c']);
  });

  it('at another place it slides at once', () => {
    const { mouse, crossed } = aMouse();
    mouse.tap();
    mouse.wait(60);
    mouse.to(0, 1);
    mouse.down();
    mouse.to(0, 3);
    expect(crossed()).toEqual(['b', 'c', 'd']);
  });

  it('right after a slide it goes on from the last word', () => {
    const { mouse, crossed } = aMouse();
    mouse.tap();
    mouse.wait(60);
    mouse.to(0, 2);
    mouse.down();
    mouse.to(0, 0);
    mouse.up();
    mouse.wait(60);
    mouse.down();
    mouse.to(0, 1);
    expect(crossed()).toEqual(['c', 'b', 'a', 'a', 'b']);
  });

  it('a third press in the same row of taps marks nothing either', () => {
    const { mouse, crossed, tap } = aMouse();
    mouse.tap();
    mouse.wait(300);
    mouse.tap();
    mouse.wait(300);
    mouse.down();
    mouse.to(0, 3);
    expect(crossed()).toEqual([]);
    expect(tap).toHaveBeenCalledTimes(2);
  });
});

describe('a mouse waits for the way sideways, as a finger does (docs/82 §5)', () => {
  it.each([35, 140])('pulled %s px straight down it marks nothing', (px) => {
    const { mouse, crossed, tap, end } = aMouse();
    mouse.down();
    for (let gone = 0; gone < px; gone += 5) mouse.by(0, 5);
    mouse.to(1, 3);
    mouse.up();
    expect([crossed(), end.mock.calls, tap.mock.calls]).toEqual([[], [], []]);
  });

  it('once it slides it may go on down', () => {
    const { mouse, crossed } = aMouse();
    mouse.down();
    mouse.to(0, 1);
    mouse.to(1, 1);
    expect(crossed()).toEqual(['a', 'b', 'f']);
  });
});

describe('a press that leaves the page before it slides is forgotten (docs/82 §5)', () => {
  it('it marks nothing when it comes back with the button still held', () => {
    const { mouse, crossed } = aMouse();
    mouse.to(1, 0);
    mouse.down();
    mouse.toSpot({ x: 20, y: 95 });
    mouse.toSpot({ x: 170, y: 95 });
    mouse.to(1, 3);
    mouse.up();
    expect(crossed()).toEqual([]);
  });

  it('the next drag that comes in from beside the page marks nothing', () => {
    const { mouse, crossed } = aMouse();
    mouse.down();
    mouse.toSpot(BESIDE);
    mouse.up();
    mouse.wait(2000);
    mouse.down();
    mouse.to(1, 3);
    mouse.to(1, 0);
    expect(crossed()).toEqual([]);
  });
});
