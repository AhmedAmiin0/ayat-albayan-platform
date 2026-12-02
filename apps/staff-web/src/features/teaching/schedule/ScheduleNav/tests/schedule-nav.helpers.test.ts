import { describe, expect, it, vi } from 'vitest';
import { navModel } from '@/features/teaching/schedule/ScheduleNav/schedule-nav.helpers';

const today = '2026-12-02';

describe('navModel', () => {
  it('defaults to this week and sends each button its search', () => {
    const onSearch = vi.fn();
    const model = navModel({ search: {}, today, onSearch });
    expect(model.view).toBe('week');
    expect(model.atToday).toBe(true);
    model.step(1);
    model.show('day');
    model.toToday();
    expect(onSearch.mock.calls).toEqual([
      [{ week: '2026-12-05' }],
      [{ view: 'day', day: undefined, week: undefined }],
      [{ day: undefined, week: undefined }],
    ]);
  });

  it('the day view reads the shown day', () => {
    const model = navModel({
      search: { view: 'day', day: '2026-12-01' },
      today,
      onSearch: vi.fn(),
    });
    expect(model.view).toBe('day');
    expect(model.atToday).toBe(false);
  });
});
