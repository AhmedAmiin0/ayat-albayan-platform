import { Link } from '@tanstack/react-router';
import { cn, Icon, Switch, t } from '@ab/web-kit';
import { IconTile } from '@/features/people/staff/settings/IconTile';
import { PART_ICON, PART_TAB, partState } from './part-row.helpers';
import type { PartRowProps } from './PartRow.types';

const LINK =
  'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-lapis hover:underline';

/** One part: what it does, who uses it, the way to its settings, and its switch. */
export function PartRow({ row, settings, switches }: PartRowProps) {
  const W = t.hr.settingsPage;
  const { name, desc } = t.hr.parts[row.part];
  const { locked, words, note } = partState(row, settings);
  const tab = row.live ? PART_TAB[row.part] : undefined;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4">
      <IconTile name={PART_ICON[row.part]} quiet={!row.live} />
      <div className="min-w-0 flex-1 basis-60">
        <p className={cn('font-semibold', !row.live && 'text-ink-2')}>{name}</p>
        <p className="text-sm text-ink-2">{desc}</p>
        {note !== null && <p className="text-sm font-medium text-act">{note}</p>}
      </div>
      <p className="text-sm text-ink-2 sm:w-52">{W.usedBy.replace('{who}', W.users[row.part])}</p>
      <span className="sm:w-24">
        {tab !== undefined && (
          <Link
            to="/admin/settings/hr"
            search={{ tab }}
            aria-label={W.partSettingsOf.replace('{part}', name)}
            className={LINK}
          >
            {W.partSettings}
            <Icon name="chevron-left" className="size-4" />
          </Link>
        )}
      </span>
      <span className="ms-auto sm:w-28">
        <Switch
          checked={switches.shown(row.part, row.on)}
          label={name}
          words={words}
          disabled={!switches.canWrite || locked}
          onCheckedChange={(on) => switches.toggle(row.part, on)}
        />
      </span>
    </li>
  );
}
