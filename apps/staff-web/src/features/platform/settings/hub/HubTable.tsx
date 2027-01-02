import { buttonVariants, Icon, type IconName, t, cn } from '@ab/web-kit';
import { HUB_DESTINATIONS, HUB_PATHS, type HubDestination } from './hub-paths';
import { HubLink } from './HubLink';
import { HubStatus } from './HubStatus';

// docs/26b §1: the name is the row's one real link stretched over the row.

const H = t.settingsHub;

const NAME: Record<HubDestination, string> = {
  values: t.settingsValues.title,
  communications: t.settingsPages.communications,
  crm: t.crmSections.title,
  hr: t.hr.parts.module.name,
  integrations: t.integrations.title,
  google: H.googleName,
  appearance: t.settings.sections.appearance,
};

const ICON: Record<HubDestination, IconName> = {
  values: 'sliders',
  communications: 'bell',
  crm: 'chat',
  hr: 'badge',
  integrations: 'globe',
  google: 'calendar',
  appearance: 'grid',
};

const DESC: Record<HubDestination, string> = {
  ...H.desc,
  crm: t.crmSections.hubDesc,
  hr: t.hr.settingsPage.hubDesc,
};

const TH = 'border-b border-rule-strong px-2.5 py-1.5 text-start text-xs font-semibold text-ink-3';
const CELL = 'border-b border-rule px-2.5 py-2.5 text-start align-middle max-sm:px-1.5';

function HubRow({ destination }: { destination: HubDestination }) {
  return (
    <tr className="relative hover:bg-sunk has-[a:focus-visible]:bg-sunk">
      <th scope="row" className={cn(CELL, 'font-normal')}>
        <HubLink
          id={`hub-${destination}`}
          href={HUB_PATHS[destination]}
          className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-bold text-ink no-underline after:absolute after:inset-0 after:content-[''] sm:min-h-8 sm:text-xl"
        >
          <Icon name={ICON[destination]} className="text-lapis" />
          <span>{NAME[destination]}</span>
        </HubLink>
        <span className="block max-w-prose truncate text-xs text-ink-3 max-sm:hidden">{DESC[destination]}</span>
      </th>
      <td className={CELL}>
        <HubStatus destination={destination} />
      </td>
      <td className={cn(CELL, 'w-24 max-sm:hidden')}>
        <span aria-hidden="true" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          {H.open}
          <Icon name="chevron-left" />
        </span>
      </td>
    </tr>
  );
}

/** The seven destinations, each with its live state. */
export function HubTable() {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{H.caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={TH}>
            {H.colSection}
          </th>
          <th scope="col" className={cn(TH, 'w-[38%] max-sm:w-[58%]')}>
            {H.colState}
          </th>
          <th scope="col" className={cn(TH, 'w-24 max-sm:hidden')}>
            <span className="sr-only">{H.colOpen}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {HUB_DESTINATIONS.map((d) => (
          <HubRow key={d} destination={d} />
        ))}
      </tbody>
    </table>
  );
}
