import { describe, expect, it } from 'vitest';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';
import { standingStep } from './standing-step';

const nobody = emptyDraft({ kind: 'package' });
const picked = { ...nobody, teacher: ABRAR };

describe('standingStep: the step that may stand open for a draft (R-OPEN-01)', () => {
  it('every step after the teacher’s falls back to it while nobody is picked', () => {
    const later = ['package', 'slot', 'invoice', 'review'] as const;
    expect(later.map((step) => standingStep(nobody, step))).toEqual(later.map(() => 'teacher'));
  });

  it('the teacher’s own step and those before it stand without a teacher', () => {
    const makeup = emptyDraft({ kind: 'makeup' });
    const early = ['students', 'missed', 'teacher'] as const;
    expect(early.map((step) => standingStep(makeup, step))).toEqual(early);
  });

  it('with a teacher every step stands', () => {
    expect(standingStep(picked, 'review')).toBe('review');
  });
});
