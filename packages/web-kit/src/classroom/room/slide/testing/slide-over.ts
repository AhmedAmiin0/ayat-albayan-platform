import { fireEvent } from '@testing-library/react';

// Test data only: jsdom draws nothing, so each word is given a place on one line.

const PITCH = 50;
const PRIMARY = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };

/**
 * The primary pointer pressed on the first word, moved over the others, and let go: the browser
 * then clicks what the first and last word share. */
export function slideOver(words: readonly HTMLElement[]): void {
  const [first] = words;
  if (!first) return;
  document.elementFromPoint = (x) => words[Math.floor(x / PITCH)] ?? null;
  Element.prototype.setPointerCapture = () => undefined;
  fireEvent.pointerDown(first, { ...PRIMARY, clientX: 1 });
  words.forEach((word, i) => fireEvent.pointerMove(word, { ...PRIMARY, clientX: i * PITCH + 1 }));
  const last = words.at(-1) ?? first;
  fireEvent.pointerUp(last, { ...PRIMARY, buttons: 0 });
  if (last.parentElement) fireEvent.click(last.parentElement);
}
