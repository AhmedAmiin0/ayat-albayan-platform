import { expect, it } from 'vitest';
import { pressMemory } from './press-memory';

it('keeps the last press of each device in one room', () => {
  const memory = pressMemory();
  expect(memory.of('lesson-1')).toEqual({});
  memory.keep('lesson-1', { mic: false });
  memory.keep('lesson-1', { cam: false });
  memory.keep('lesson-1', { mic: true });
  expect(memory.of('lesson-1')).toEqual({ mic: true, cam: false });
});

it('knows nothing of another room, and nothing once it was told to forget', () => {
  const memory = pressMemory();
  memory.keep('lesson-1', { mic: false });
  expect(memory.of('lesson-2')).toEqual({});
  memory.keep('lesson-2', { cam: false });
  expect(memory.of('lesson-2')).toEqual({ cam: false });
  expect(memory.of('lesson-1')).toEqual({});
  memory.forget();
  expect(memory.of('lesson-2')).toEqual({});
});
