import { Card, cn, FormAlert, Switch, t } from '@ab/web-kit';
import { partsOnText } from '@/features/people/staff/api';
import { IconTile } from '@/features/people/staff/IconTile';
import type { ModuleBannerProps } from './ModuleBanner.types';

/** The switch over the three parts, and how many of them work. */
export function ModuleBanner({ on, parts, switches }: ModuleBannerProps) {
  const { name, desc } = t.hr.parts.module;
  const shown = switches.shown('module', on);
  const error = switches.errorOf('module');
  return (
    <Card
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4',
        shown && 'border-transparent bg-ok-soft',
      )}
    >
      <IconTile name="badge" tone={shown ? 'raised' : 'quiet'} />
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-lg font-bold">{name}</h2>
        <p className="text-sm text-ink-2">{desc}</p>
      </div>
      <p role="status" className="text-sm font-semibold text-ink-2">
        {partsOnText(parts)}
      </p>
      <Switch
        checked={shown}
        label={name}
        words={t.hr.settingsPage.words}
        disabled={!switches.canWrite}
        onCheckedChange={(next) => switches.toggle('module', next)}
      />
      {error !== null && <FormAlert className="basis-full">{error}</FormAlert>}
    </Card>
  );
}
