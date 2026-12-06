import { Button, SegmentedControl, t, WebPushToggle } from '@ab/web-kit';
import { NotificationList } from '@/features/messaging/notifications/NotificationList';
import { BELL_FILTER_OPTIONS, POPOVER_CLASS } from './panel-view';
import type { NotificationPanelProps } from './NotificationPanel.types';
import { useNotificationPanel } from './use-notification-panel';

/** R-NOT-01. */
export function NotificationPanel({ onPick, bare = false }: NotificationPanelProps) {
  const v = useNotificationPanel();
  return (
    <section aria-labelledby={v.titleId} className="grid text-sm text-ink">
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-2">
        <h2 id={v.titleId} className="text-base font-bold">
          {t.bell.title}
        </h2>
        {v.unread > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={v.markAll.isPending}
            onClick={() => v.markAll.mutate(undefined)}
          >
            {t.bell.markAll}
          </Button>
        )}
        {v.any && (
          <SegmentedControl
            label={t.bell.filter.label}
            value={v.filter}
            onChange={v.setFilter}
            options={BELL_FILTER_OPTIONS}
          />
        )}
      </header>
      <div className={bare ? undefined : POPOVER_CLASS}>
        <NotificationList onPick={onPick} filter={v.filter} />
      </div>
      <WebPushToggle />
    </section>
  );
}
