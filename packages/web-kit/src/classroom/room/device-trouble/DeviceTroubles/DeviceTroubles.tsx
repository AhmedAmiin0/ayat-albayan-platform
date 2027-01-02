import { handToChrome } from '@ab/web-kit/classroom/flow/InAppNotice';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DeviceTroublesProps } from './DeviceTroubles.types';
import { troublesView } from './device-troubles.helpers';

/** Why the camera or microphone is not open, how to allow it here, and the next press. */
export function DeviceTroubles({ troubles, onRetry, onLeave, onClose }: DeviceTroublesProps) {
  if (troubles.length === 0) return null;
  const { lines, steps, chrome } = troublesView(troubles);
  return (
    <section aria-label={t.classroom.deviceHelp.label} className="grid gap-2">
      {lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
      {steps && <p className="text-sm text-ink-2">{steps}</p>}
      <div className="flex flex-wrap gap-2">
        {chrome && (
          <Button
            type="button"
            size="sm"
            className="sm:min-h-11"
            onClick={() => handToChrome(chrome, onLeave)}
          >
            {t.classroom.inApp.openChrome}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="sm:min-h-11"
          onClick={onRetry}
        >
          {t.classroom.retry}
        </Button>
        {onClose && (
          <Button type="button" size="sm" variant="ghost" className="sm:min-h-11" onClick={onClose}>
            {t.common.close}
          </Button>
        )}
      </div>
    </section>
  );
}
