import { t } from '@ab/web-kit';
import { describe, expect, it, vi } from 'vitest';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { familyChoices } from '@/features/sales/sales-money/use-sales-family-actions/family-choices';

const setters = () => ({ setCourse: vi.fn(), setTrialFor: vi.fn() });

describe('familyChoices', () => {
  it('offers course days for any child with a course, a trial date only for her own', () => {
    const mine = student({ id: 'a', status: 'trial' });
    const other = student({ id: 'b', status: 'trial', mine: false, open: [OPEN_SUB] });
    const choices = familyChoices([mine, other], setters());
    expect(choices.course.title).toBe(t.booking.courseDays);
    expect(choices.course.list.map((s) => s.id)).toEqual(['b']);
    expect(choices.trial.list.map((s) => s.id)).toEqual(['a']);
  });

  it('opens the course by id and the trial date with the student reference', () => {
    const set = setters();
    const child = student({ id: 'a', name: 'n', code: 'AB-0001' });
    const choices = familyChoices([child], set);
    choices.course.open(child);
    choices.trial.open(child);
    expect(set.setCourse).toHaveBeenCalledWith('a');
    expect(set.setTrialFor).toHaveBeenCalledWith({ id: 'a', name: 'n', code: 'AB-0001' });
  });
});
