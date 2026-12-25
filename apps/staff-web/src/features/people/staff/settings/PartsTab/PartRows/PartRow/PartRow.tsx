import { Link } from '@tanstack/react-router';
import { cn, FormAlert, Icon, Switch, t } from '@ab/web-kit';
import { IconTile } from '@/features/people/staff/IconTile';
import { LINK, PART_ICON, PART_TAB, partState } from './part-row.helpers';
import type { PartRowProps } from './PartRow.types';

/** One part: what it does, who uses it, the way to its settings, and its switch. */
export function PartRow({ row, settings, switches }: PartRowProps) {
  const W = t.hr.settingsPage;
  const { name, desc } = t.hr.parts[row.part];
  const { works, on, locked, words, note } = partState(row, settings);
  const error = switches.errorOf(row.part);
  const tab = works ? PART_TAB[row.part] : undefined;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4">
      <IconTile name={PART_ICON[row.part]} tone={works ? 'soft' : 'quiet'} />
      <div className="min-w-0 flex-1 basis-60">
        <p className={cn('font-semibold', !works && 'text-ink-2')}>{name}</p>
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
          checked={switches.shown(row.part, on)}
          label={name}
          words={words}
          disabled={!switches.canWrite || locked}
          onCheckedChange={(next) => switches.toggle(row.part, next)}
        />
      </span>
      {error !== null && <FormAlert className="basis-full">{error}</FormAlert>}
    </li>
  );
}
