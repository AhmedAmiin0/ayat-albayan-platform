import { leadStatusStyle } from '@ab/money';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { Tabs } from './Tabs';

const STAGES = (['new', 'contacted', 'trial_booked', 'lost'] as const).map((stage, i) => ({
  value: stage,
  label: t.enums.leadStatus[stage],
  count: i * 3,
  mark: leadStatusStyle[stage],
}));
const noop = () => undefined;

/**
 * Stage tabs with their status marks (a shape as well as a colour, never spoken) at 360 px in RTL
 * and LTR, light and dark. Tabs have no motion of their own; each is a 44 px target on a phone.
 */
export function TabsShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((c) => (
        <section
          key={c.key}
          aria-label={c.key}
          dir={c.dir}
          data-theme={c.theme}
          className="flex max-w-90 flex-col bg-card p-3"
        >
          <Tabs
            label={t.leads.status}
            idPrefix={`${c.key}-stages`}
            tabs={STAGES}
            value="contacted"
            onChange={noop}
          />
        </section>
      ))}
    </div>
  );
}
