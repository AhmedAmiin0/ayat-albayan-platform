import { NoticeButton } from '@ab/web-kit/classroom/flow/NoticeButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { InAppNoticeProps } from './InAppNotice.types';
import { useInAppNotice } from './use-in-app-notice';

/**
 * In the room's top, not over it: WhatsApp's and similar in-app browsers hold the sound back and
 * may reload the page, so staff are offered Chrome (Android) or the link to paste there.
 */
export function InAppNotice(props: InAppNoticeProps) {
  const notice = useInAppNotice(props);
  if (!notice.open) return null;
  return (
    <aside
      aria-label={t.classroom.inApp.label}
      aria-describedby={notice.id}
      className="grid gap-3 rounded-md border border-rule bg-raised p-3"
    >
      <p id={notice.id} className="text-sm text-ink">
        {t.classroom.inApp.body}
      </p>
      <div className="flex flex-wrap gap-2">
        {notice.openChrome && (
          <NoticeButton onClick={notice.openChrome}>{t.classroom.inApp.openChrome}</NoticeButton>
        )}
        <NoticeButton variant="secondary" onClick={notice.copyLink}>
          {t.classroom.inApp.copyLink}
        </NoticeButton>
        <NoticeButton variant="ghost" onClick={notice.close}>
          {t.common.close}
        </NoticeButton>
      </div>
      <p role="status" className="text-sm text-ink-2 empty:sr-only">
        {notice.note}
      </p>
      {notice.byHand && (
        <p dir="ltr" className="select-all break-all text-sm text-ink">
          {props.href}
        </p>
      )}
    </aside>
  );
}
