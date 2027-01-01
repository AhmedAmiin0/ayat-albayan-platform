import type { mouseOver } from './mouse-over';

// Test data only: what a hand does on the first row's first word without meaning a slide
// (docs/82 §5), over two rows of three words.

type Mouse = ReturnType<typeof mouseOver>;

const BESIDE = { x: -30, y: 15 };

/** A touchpad that holds the button for the second touch right after a tap. */
export function pressAfterTap(mouse: Mouse): void {
  mouse.tap();
  mouse.wait(150);
  mouse.down();
  mouse.to(0, 2);
  mouse.up();
}

export function pulledDown(mouse: Mouse): void {
  mouse.down();
  mouse.by(0, 35);
  mouse.to(1, 2);
  mouse.up();
}

/** Let go beside the page, then another drag from there into it. */
export function letGoBeside(mouse: Mouse): void {
  mouse.down();
  mouse.toSpot(BESIDE);
  mouse.up();
  mouse.down();
  mouse.to(1, 2);
  mouse.up();
}
