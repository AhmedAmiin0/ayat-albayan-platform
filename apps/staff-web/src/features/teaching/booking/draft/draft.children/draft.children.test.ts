import { describe, expect, it } from 'vitest';
import { childrenOf } from './draft.children';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';

const SARA = { id: 's1', name: 'Sara', code: 'AB-0001', gender: 'female' as const };
const JOUD = { id: 's2', name: 'Joud', code: 'AB-0002' };
const typed = (gender?: 'female' | 'male' | '') => ({
  ...emptyDraft({ kind: 'trial' }),
  newStudent: {
    name: 'Sara',
    guardianName: '',
    guardianPhone: '',
    ...(gender === undefined ? {} : { gender }),
  },
});

describe('childrenOf: whose lists of teachers the wizard asks for (R-OPEN)', () => {
  it('names every picked student, siblings and other families too', () => {
    expect(childrenOf({ ...emptyDraft(), students: [SARA, JOUD] })).toEqual([SARA, JOUD]);
  });

  it('a lead is asked for by the gender typed in the first step', () => {
    expect(childrenOf(typed('female'))).toEqual([{ gender: 'female' }]);
    expect(childrenOf(typed(''))).toEqual([{ gender: '' }]);
  });

  it('asks once without a child when nothing is known', () => {
    expect(childrenOf(emptyDraft())).toEqual([{ gender: undefined }]);
  });
});
