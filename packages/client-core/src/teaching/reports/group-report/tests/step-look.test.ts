import { expect, it } from 'vitest';
import { STEP_LOOK } from '../step-look';

it('a refused send has the sign of what stopped, not of what is under way (docs/07 §6)', () => {
  expect(STEP_LOOK.failed).toEqual({ tone: 'bad', glyph: 'struck' });
});
