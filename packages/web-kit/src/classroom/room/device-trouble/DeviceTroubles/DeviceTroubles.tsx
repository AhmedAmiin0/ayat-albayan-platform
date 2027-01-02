import { handToChrome } from '@ab/web-kit/classroom/flow/InAppNotice';
import { NoticeButton } from '@ab/web-kit/classroom/flow/NoticeButton';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DeviceTroublesProps } from './DeviceTroubles.types';
import { troublesView } from './device-troubles.helpers';

/** Why the camera or microphone is not open, how to allow it here, and the next press. */
export function DeviceTroubles({ troubles, onRetry, onLeave, onClose }: DeviceTroublesProps) {
  const { lines, steps, chrome } = troublesView(troubles);
  if (lines.length === 0) return null;
  return (
    <section aria-label={t.classroom.deviceHelp.label} className="grid gap-2">
      {lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
      {steps && <p className="text-sm text-ink-2">{steps}</p>}
      <div className="flex flex-wrap gap-2">
        {chrome && (
          <NoticeButton onClick={() => handToChrome(chrome, onLeave)}>
            {t.classroom.inApp.openChrome}
          </NoticeButton>
        )}
        <NoticeButton variant="secondary" onClick={onRetry}>
          {t.classroom.retry}
        </NoticeButton>
        {onClose && (
          <NoticeButton variant="ghost" onClick={onClose}>
            {t.common.close}
          </NoticeButton>
        )}
      </div>
    </section>
  );
}
