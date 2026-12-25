import { Checkbox, t } from '@ab/web-kit';
import type { AudienceTicksProps } from './AudienceTicks.types';

/** Families and people who never wrote come in only when ticked (rules 4, 5). */
export function AudienceTicks({ families, neverWrote, onTick }: AudienceTicksProps) {
  const T = t.crm.campaigns.ticks;
  return (
    <div className="grid gap-1">
      <Checkbox
        label={T.families}
        checked={families}
        onCheckedChange={(on) => onTick('families', on)}
      />
      <Checkbox
        label={T.neverWrote}
        checked={neverWrote}
        onCheckedChange={(on) => onTick('never_wrote', on)}
      />
    </div>
  );
}
