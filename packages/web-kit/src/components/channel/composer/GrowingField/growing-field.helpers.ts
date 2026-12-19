import type { Ref } from 'react';

// No max-height and no inner scroll: the field is as tall as its text, and the area around it
// decides how much shows (docs/77 Task 9). min-h-11 keeps the 44 px target on one line.
export const growingFieldClass =
  'block w-full min-h-11 resize-none overflow-y-hidden bg-transparent px-3 py-2.5 text-base ' +
  'leading-normal text-ink outline-none placeholder:text-ink-3 disabled:cursor-not-allowed ' +
  'disabled:text-ink-3 sm:text-sm';

/**
 * The box takes the height of all its text, with no cap. Set by hand on every engine rather than
 * with `field-sizing: content`, which some browsers still lack and an explicit height overrides.
 */
export function fitHeight(el: HTMLTextAreaElement | null): void {
  if (el === null) return;
  el.style.height = 'auto';
  el.style.height = `${String(el.scrollHeight)}px`;
}

/** Hands the element to the caller's ref, an object or a callback. */
export function passRef(ref: Ref<HTMLTextAreaElement> | undefined, el: HTMLTextAreaElement | null) {
  if (typeof ref === 'function') ref(el);
  else if (ref) ref.current = el;
}
