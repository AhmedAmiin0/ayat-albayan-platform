import { describe, expect, it } from 'vitest';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';
import { keepsLastTeacher } from '@/features/teaching/booking/WizardBody/TeacherPane/last-teacher';

const TRIAL = { upcomingId: null, upcomingAt: null, count: 1 };
const HINT = { teacherId: ABRAR.id, startsAt: null };

describe('keepsLastTeacher', () => {
  it('is true on a new trial date while the hinted teacher is picked', () => {
    const draft = { ...emptyDraft({ trial: true }), trialDate: TRIAL, teacher: ABRAR };
    expect(keepsLastTeacher(draft, HINT)).toBe(true);
  });

  it('is false outside a new trial date', () => {
    const draft = { ...emptyDraft({ trial: true }), teacher: ABRAR };
    expect(keepsLastTeacher(draft, HINT)).toBe(false);
  });

  it('is false without a hint', () => {
    const draft = { ...emptyDraft({ trial: true }), trialDate: TRIAL, teacher: ABRAR };
    expect(keepsLastTeacher(draft, null)).toBe(false);
  });

  it('is false once another teacher is picked', () => {
    const draft = { ...emptyDraft({ trial: true }), trialDate: TRIAL, teacher: ABRAR };
    expect(keepsLastTeacher(draft, { ...HINT, teacherId: 'other' })).toBe(false);
  });
});
