import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DeviceCheckController } from '@ab/web-kit/classroom/entry/use-device-check';

/** One alert per distinct problem (a refused mic and camera read as two lines, «none» as one). */
export function Problems({ check }: { check: DeviceCheckController }) {
  const lines = [...new Set([check.mic.problem, check.cam.problem])].filter((x) => x !== null);
  if (lines.length === 0) return null;
  return (
    <FormAlert>
      <span className="flex flex-wrap items-center gap-x-3">
        {lines.join(' · ')}
        <Button type="button" variant="ghost" size="sm" onClick={check.retry}>
          {t.classroom.retry}
        </Button>
      </span>
    </FormAlert>
  );
}
