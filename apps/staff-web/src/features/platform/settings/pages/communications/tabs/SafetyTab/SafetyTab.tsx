import { DangerFrame } from '@/components/settings/fields/DangerFrame';
import { IntegrationsPanel } from '@/features/platform/integrations';
import { SegmentedControl, t } from '@ab/web-kit';
import { CrmCutoverCard } from '@/features/platform/settings/pages/communications/CrmCutoverCard';
import { DRIVER_GROUPS } from './safety-drivers';
import type { SafetyTabProps } from './SafetyTab.types';
import { useSafetyTab } from './use-safety-tab';

/** One driver at a time, one save; emptying the allow-list still asks first (docs/23 §2d tab 5). */
export function SafetyTab({ settings, onNote, drafts }: SafetyTabProps) {
  const view = useSafetyTab();
  return (
    <div className="grid max-w-3xl gap-6">
      <DangerFrame>
        <CrmCutoverCard settings={settings} />
      </DangerFrame>
      <SegmentedControl
        label={t.communicationsHub.safetyDrivers.label}
        options={view.options}
        value={view.driver}
        onChange={view.onDriver}
      />
      {/* The segment names the driver: its group heading stays for screen readers only. */}
      <div className="min-w-0 [&_[role=group]>h3]:sr-only">
        <IntegrationsPanel
          key={view.driver}
          query=""
          onSaved={onNote}
          groups={DRIVER_GROUPS[view.driver]}
          title={view.options.find((o) => o.value === view.driver)?.label}
          intro={t.communicationsHub.safetyIntro}
          drafts={drafts}
        />
      </div>
    </div>
  );
}
