import { Button, NuqtaGlyph, t } from '@ab/web-kit';
import { weeklyHoursLabel } from './track';

interface Props {
  hours: number;
  pending: boolean;
  failed: boolean;
  onCancel: () => void;
  onSave: () => void;
}

/** Save stays enabled with errors: it is refused and focus goes to the first (docs/07 §8). */
export function AvailabilityFoot({ hours, pending, failed, onCancel, onSave }: Props) {
  return (
    <div className="sticky bottom-0 z-10 mt-[18px] flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-page py-4">
      <p className="text-xs text-ink-2 tabular-nums">{weeklyHoursLabel(hours)}</p>
      {failed && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <NuqtaGlyph shape="struck" />
          <span>{t.common.error}</span>
        </p>
      )}
      <div className="flex w-full gap-2.5 sm:w-auto [&>*]:max-sm:flex-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="button" disabled={pending} onClick={onSave}>
          {pending ? t.common.saving : t.availability.save}
        </Button>
      </div>
    </div>
  );
}
