import type { HeldCalls } from './held-calls.types';

interface Held {
  answer: (value: unknown) => void;
  refuse: (error: Error) => void;
}

/** Calls that a test answers or refuses when it wants to, all of those waiting at once. */
export function heldCalls(): HeldCalls {
  const held: Held[] = [];
  const settle = (by: (call: Held) => void) => {
    for (const call of held.splice(0)) by(call);
  };
  return {
    hold: () => new Promise((answer, refuse) => void held.push({ answer, refuse })),
    waiting: () => held.length,
    answer: (value) => settle((call) => call.answer(value)),
    refuse: (error) => settle((call) => call.refuse(error)),
  };
}
