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
 * and LTR, light and dark; in the LTR frames the Arabic labels keep their counts after them.
 * Tabs have no motion of their own; each is a 44 px target on a phone.
 */
export function TabsShowcase() {
  const frames = SHOWCASE_FRAMES.map((c) => ({ ...c, prefix: `${c.key}-stages` }));
  return (
    <ul className="grid list-none gap-3 p-4">
      {frames.map(({ key, dir, theme, prefix }) => (
        <li key={key}>
          <section aria-label={key} dir={dir} data-theme={theme} className="max-w-90 bg-card p-3">
            <Tabs
              label={t.leads.status}
              idPrefix={prefix}
              tabs={STAGES}
              value="contacted"
              onChange={noop}
            />
          </section>
        </li>
      ))}
    </ul>
  );
}
