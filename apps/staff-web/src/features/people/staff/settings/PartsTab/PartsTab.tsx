import { t } from '@ab/web-kit';
import { ModuleBanner } from './ModuleBanner';
import { OlderClients } from './OlderClients';
import { PartRows } from './PartRows';
import { TurnOnDialog } from './TurnOnDialog';
import type { PartsTabProps } from './PartsTab.types';
import { usePartsTab } from './use-parts-tab';

/** Board Main: the module with the three parts it governs, then the two that stand alone. */
export function PartsTab(props: PartsTabProps) {
  const { words, switches, mastered, alone, ...v } = usePartsTab(props);
  return (
    <div className="grid gap-4">
      <section
        aria-label={t.hr.settingsPage.older.title}
        className="grid gap-1.5 rounded-md bg-act-soft px-4 py-3"
      >
        <h2 className="text-sm font-bold">{t.hr.settingsPage.older.title}</h2>
        <OlderClients />
      </section>
      <ModuleBanner on={props.settings.on} parts={mastered} switches={switches} />
      <PartRows
        label={t.hr.parts.module.name}
        parts={mastered}
        settings={props.settings}
        switches={switches}
      />
      <div className="mt-2 grid gap-0.5">
        <h2 className="text-base font-bold">{words.title}</h2>
        <p className="text-sm text-ink-2">{words.desc}</p>
      </div>
      <PartRows label={words.title} parts={alone} settings={props.settings} switches={switches} />
      {v.asked && <TurnOnDialog part={v.asked} onYes={v.onYes} onClose={v.onNo} />}
    </div>
  );
}
