import type { LineCheckView } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { t, useClock } from '@ab/web-kit';
import { fullTime } from '@/features/messaging/inbox';

export function useLineStatus(line: WaLine, view: LineCheckView) {
  const clock = useClock();
  const s = t.templates.settings.lines;
  return {
    s,
    required: line === 'notifications',
    checkedAt: s.checkedAt.replace('{time}', fullTime(view.checked_at, clock)),
  };
}
