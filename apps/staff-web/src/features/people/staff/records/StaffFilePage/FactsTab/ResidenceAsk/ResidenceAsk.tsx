import { Button, t } from '@ab/web-kit';
import type { ResidenceAskProps } from './ResidenceAsk.types';

/** Nobody said yet whether the person lives abroad, and no paper is missing because of it. */
export function ResidenceAsk({ onAnswer }: ResidenceAskProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md bg-act-soft px-4 py-3">
      <p className="min-w-0 flex-1 basis-64 text-sm font-medium text-act">
        {t.hr.file.residenceAsk}
      </p>
      {onAnswer && (
        <Button variant="secondary" size="sm" onClick={onAnswer}>
          {t.hr.file.residenceSet}
        </Button>
      )}
    </div>
  );
}
