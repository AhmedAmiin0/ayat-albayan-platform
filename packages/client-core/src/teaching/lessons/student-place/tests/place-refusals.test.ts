import { expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { placeRefusals } from '..';
import { WORDS } from './words';

const texts = {
  ...{ words: WORDS, when: (at: string) => at, lessonAt: '2027-02-01T14:00:00.000Z' },
  ...{ fallback: 'not saved', previewFallback: 'not read' },
};
const place = { scope: 'one' as const, error: null, previewError: null };

it('a save and a preview each say their refusal, or what failed', () => {
  expect(placeRefusals(place, texts)).toEqual({ error: null, previewError: null });
  const known = new ApiError(409, { code: 'last_student' });
  const both = { ...place, error: known, previewError: known };
  expect(placeRefusals(both, texts)).toEqual({ error: 'last', previewError: 'last' });
  const broken = { ...place, error: new Error('x'), previewError: new Error('x') };
  expect(placeRefusals(broken, texts)).toEqual({ error: 'not saved', previewError: 'not read' });
});
