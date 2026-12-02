import { revealStep } from './reveal-step';

const state = { open: true, content: 40, revealed: false, mountedOpen: false };

test.each([
  [{ open: false }, 'skip'],
  [{ open: false, revealed: true }, 'run'],
  [{ open: false, revealed: true, mountedOpen: true }, 'run'],
  [{ content: 0 }, 'wait'],
  [{ content: 0, mountedOpen: true }, 'wait'],
  [{ mountedOpen: true }, 'jump'],
  [{}, 'run'],
  [{ revealed: true }, 'run'],
])('revealStep %j → %s', (change, step) => {
  expect(revealStep({ ...state, ...change })).toBe(step);
});
