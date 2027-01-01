import { createEvent, fireEvent } from '@testing-library/react';

// Test data only: jsdom draws nothing, so the words are laid out in rows, and a mouse goes over
// them at times the test sets.

interface Spot {
  x: number;
  y: number;
}

const PITCH = 50;
const ROW = 40;
const FIRST: Spot = { x: 20, y: 15 };
const START_MS = 10_000;
const MOUSE = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' };

type Send = 'pointerDown' | 'pointerMove' | 'pointerUp' | 'click';

/** A mouse over the words' rows; outside them it is beside the page. */
export function mouseOver(rows: readonly (readonly HTMLElement[])[]) {
  const under = (at: Spot): HTMLElement | null =>
    rows[Math.floor(at.y / ROW)]?.[Math.floor(at.x / PITCH)] ?? null;
  document.elementFromPoint = (x, y) => under({ x, y });
  Element.prototype.setPointerCapture = () => undefined;
  const now = { at: FIRST, time: START_MS, buttons: 0, pressed: under(FIRST) };
  const send = (type: Send) => {
    const target = under(now.at) ?? document.body;
    const init = { ...MOUSE, buttons: now.buttons, clientX: now.at.x, clientY: now.at.y };
    const event = createEvent[type](target, init);
    Object.defineProperty(event, 'timeStamp', { value: now.time });
    fireEvent(target, event);
  };
  const mouse = {
    /** The middle of a word, by its row and place in it. */
    to: (row: number, place: number) =>
      mouse.toSpot({ x: FIRST.x + place * PITCH, y: FIRST.y + row * ROW }),
    toSpot: (at: Spot) => {
      const from = under(now.at);
      now.at = at;
      if (from !== null && under(at) === null)
        fireEvent.pointerOut(from, { ...MOUSE, relatedTarget: document.body });
      send('pointerMove');
    },
    by: (x: number, y: number) => mouse.toSpot({ x: now.at.x + x, y: now.at.y + y }),
    wait: (ms: number) => {
      now.time += ms;
    },
    down: () => {
      now.buttons = 1;
      now.pressed = under(now.at);
      send('pointerDown');
    },
    /** The browser clicks a word only when it was pressed and let go on it. */
    up: () => {
      now.buttons = 0;
      send('pointerUp');
      if (now.pressed !== null && now.pressed === under(now.at)) send('click');
    },
    /** Pressed on a word and let go at once. */
    tap: () => {
      mouse.down();
      mouse.up();
    },
  };
  return mouse;
}
