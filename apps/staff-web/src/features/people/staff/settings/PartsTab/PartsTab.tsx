import { FormAlert, t } from '@ab/web-kit';
import { ModuleBanner } from './ModuleBanner';
import { PartRows } from './PartRows';
import type { PartsTabProps } from './PartsTab.types';
import { usePartsTab } from './use-parts-tab';

/** Board Main: the module with the three parts it governs, then the two that stand alone. */
export function PartsTab(props: PartsTabProps) {
  const { switches, error, mastered, alone } = usePartsTab(props);
  const W = t.hr.settingsPage.alone;
  return (
    <div className="grid gap-4">
      {error !== null && <FormAlert>{error}</FormAlert>}
      <ModuleBanner on={props.settings.on} parts={mastered} switches={switches} />
      <PartRows
        label={t.hr.parts.module.name}
        parts={mastered}
        settings={props.settings}
        switches={switches}
      />
      <div className="mt-2 grid gap-0.5">
        <h2 className="text-base font-bold">{W.title}</h2>
        <p className="text-sm text-ink-2">{W.desc}</p>
      </div>
      <PartRows label={W.title} parts={alone} settings={props.settings} switches={switches} />
    </div>
  );
}
