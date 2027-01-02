import { NoticeButton } from '@ab/web-kit/classroom/flow/NoticeButton';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { DeviceTroublesProps } from './DeviceTroubles.types';
import { troublesView } from './device-troubles.helpers';
import { OutOfApp } from './OutOfApp';

/** Why the camera or microphone is not open, how to allow it here, and the next press. */
export function DeviceTroubles({ troubles, onRetry, onLeave, onClose }: DeviceTroublesProps) {
  const { lines, outOfApp } = troublesView(troubles);
  if (lines.length === 0) return null;
  return (
    <section aria-label={t.classroom.deviceHelp.label} className="grid gap-2">
      {lines.map(({ text, steps }) => (
        <FormAlert key={text}>
          <span className={cn('block', steps && 'font-semibold')}>{text}</span>
          {steps && <span className="block">{steps}</span>}
        </FormAlert>
      ))}
      <div className="flex flex-wrap gap-2">
        {outOfApp && <OutOfApp onLeave={onLeave} />}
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
