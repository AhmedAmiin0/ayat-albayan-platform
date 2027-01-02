import { NoticeButton } from '@ab/web-kit/classroom/flow/NoticeButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ClosedByStaffProps } from './ClosedByStaff.types';
import { noticesOf } from './closed-by-staff.helpers';

/**
 * A staff member closed one's own microphone or camera. It stays until the device is on again or
 * the notice is put away: a line that leaves by itself is gone when the person looks back.
 */
export function ClosedByStaff({ room }: ClosedByStaffProps) {
  return noticesOf(room).map(({ device, line, open, onOpen, onClose }) => (
    <div
      key={device}
      role="alert"
      className="flex flex-wrap items-center gap-2 rounded-md border border-rule bg-raised px-3 py-2"
    >
      <p className="grow text-sm font-semibold text-ink">{line}</p>
      <NoticeButton variant="secondary" onClick={onOpen}>
        {open}
      </NoticeButton>
      <NoticeButton variant="ghost" onClick={onClose}>
        {t.common.close}
      </NoticeButton>
    </div>
  ));
}
