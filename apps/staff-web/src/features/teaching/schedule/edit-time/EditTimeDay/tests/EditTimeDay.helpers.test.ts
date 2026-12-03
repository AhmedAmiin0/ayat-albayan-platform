import { describe, expect, it, vi } from 'vitest';
import { dayText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import { editTimeDay } from '@/features/teaching/schedule/edit-time/EditTimeDay/EditTimeDay.helpers';

const DAYS = ['2026-10-05', '2026-10-06'];

describe('editTimeDay (R-SCH-11)', () => {
  it('a day among the chips is not off-chip; any other day is', () => {
    const day = editTimeDay(DAYS, vi.fn());
    expect(day.offChip('2026-10-06')).toBe(false);
    expect(day.offChip('2026-11-01')).toBe(true);
  });

  it('labels each chip with its day text', () => {
    expect(editTimeDay(DAYS, vi.fn()).options).toEqual([
      { value: '2026-10-05', label: dayText('2026-10-05') },
      { value: '2026-10-06', label: dayText('2026-10-06') },
    ]);
  });

  it('the other-date field picks a typed day and ignores an emptied one', () => {
    const onDate = vi.fn();
    const day = editTimeDay(DAYS, onDate);
    day.onOther({ target: { value: '' } });
    expect(onDate).not.toHaveBeenCalled();
    day.onOther({ target: { value: '2026-12-01' } });
    expect(onDate).toHaveBeenCalledWith('2026-12-01');
  });
});
