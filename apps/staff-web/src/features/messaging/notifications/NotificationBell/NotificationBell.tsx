import { Icon, IconButton, cn } from '@ab/web-kit';
import { NotificationPanel } from '@/features/messaging/notifications/NotificationPanel';
import { badgeText } from './badge-text';
import { useNotificationBell } from './use-notification-bell';

/**
 * The bell (R-NOT-01) for staff holding notifications.push; renders nothing for anyone else.
 * A non-modal disclosure: the panel drops from the inline end of the button (left in RTL),
 * full-width under the bar on phones; it closes on a pick, a tap outside and Esc, and focus
 * goes back to the bell. The list polls every 30s so the saffron badge stays current.
 */
export function NotificationBell() {
  const v = useNotificationBell();
  if (!v.allowed) return null;
  return (
    <div ref={v.box} className="relative shrink-0">
      <IconButton
        ref={v.button}
        label={v.name}
        aria-expanded={v.open}
        onClick={v.toggle}
        className={cn('relative text-ink-2', v.open && 'bg-sunk text-ink')}
      >
        <Icon name="bell" />
        {v.unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -end-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-act px-1 text-2xs leading-none font-bold text-card tabular-nums ring-2 ring-card"
          >
            {badgeText(v.unread)}
          </span>
        )}
      </IconButton>
      {v.open && (
        <div className="absolute end-0 top-full z-30 mt-1.5 w-88 overflow-hidden rounded-md border border-rule bg-card text-start shadow-pop max-sm:fixed max-sm:inset-x-2 max-sm:top-16 max-sm:w-auto">
          <NotificationPanel onPick={v.close} />
        </div>
      )}
    </div>
  );
}
