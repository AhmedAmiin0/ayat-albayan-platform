import { Button, Icon, SegmentedControl, t } from '@ab/web-kit';
import { VIEWS } from './nav-view';
import type { ScheduleNavProps } from './ScheduleNav.types';
import { navModel } from './schedule-nav.helpers';

/** Viewer's zone (R-SCH-01); day to week opens that week; week to day opens today or Saturday. */
export function ScheduleNav(props: ScheduleNavProps) {
  const { view, nav, atToday, label, step, show, toToday } = navModel(props);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedControl label={t.schedule.viewLabel} options={VIEWS} value={view} onChange={show} />
      <Button type="button" variant="secondary" size="sm" onClick={() => step(-1)}>
        <Icon name="chevron-right" />
        {nav.prev}
      </Button>
      <Button type="button" variant="secondary" size="sm" disabled={atToday} onClick={toToday}>
        {nav.now}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={() => step(1)}>
        {nav.next}
        <Icon name="chevron-left" />
      </Button>
      <span aria-live="polite" className="ms-1 text-sm font-semibold tabular-nums">
        {label}
      </span>
      <span className="text-xs text-ink-3">{t.schedule.viewerTime}</span>
    </div>
  );
}
