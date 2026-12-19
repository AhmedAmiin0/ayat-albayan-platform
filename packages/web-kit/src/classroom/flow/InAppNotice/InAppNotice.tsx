import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { InAppNoticeProps } from './InAppNotice.types';
import { useInAppNotice } from './use-in-app-notice';

/**
 * Over the room, not instead of it: WhatsApp's and similar in-app browsers hold the sound back and
 * may reload the page, so staff are offered Chrome (Android) or the link to paste there.
 */
export function InAppNotice(props: InAppNoticeProps) {
  const notice = useInAppNotice(props);
  if (!notice.open) return null;
  return (
    <aside
      aria-labelledby={notice.id}
      className="fixed inset-x-3 top-3 z-50 mx-auto grid max-w-md animate-drop-in gap-3 rounded-lg border border-rule bg-raised p-3 shadow-pop"
    >
      <p id={notice.id} className="text-sm text-ink">
        {t.classroom.inApp.body}
      </p>
      <div className="flex flex-wrap gap-2">
        {notice.openChrome && (
          <Button type="button" size="sm" onClick={notice.openChrome}>
            {t.classroom.inApp.openChrome}
          </Button>
        )}
        <Button type="button" size="sm" variant="secondary" onClick={notice.copyLink}>
          {t.classroom.inApp.copyLink}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={notice.close}>
          {t.common.close}
        </Button>
      </div>
      {notice.copy === 'copied' && (
        <p role="status" className="text-xs text-ink-2">
          {t.classroom.inApp.copied}
        </p>
      )}
      {notice.copy === 'failed' && (
        <p role="status" dir="ltr" className="select-all break-all text-xs text-ink-2">
          {props.href}
        </p>
      )}
    </aside>
  );
}
