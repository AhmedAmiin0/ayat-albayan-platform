import { paperKindName } from '@ab/shared';
import { Icon, IconButton, locale, Pill, Switch, t } from '@ab/web-kit';
import { CELL } from '@/features/people/staff/StaffTable';
import { IconTile } from '@/features/people/staff/settings/IconTile';
import { kindIcon, keepText, remindTexts } from './kind-row.helpers';
import type { KindRowProps } from './KindRow.types';
import { Reminders } from './Reminders';

const PHONE_LABEL = 'text-xs text-ink-3 sm:hidden';

export function KindRow({ kind, canWrite, isRequired, onRequire, onEdit }: KindRowProps) {
  const K = t.hr.paperKinds;
  const name = paperKindName(kind, locale);
  return (
    <tr>
      <td className={`${CELL} max-sm:order-1 max-sm:min-w-0 max-sm:flex-1`}>
        <span className="flex items-center gap-3">
          <IconTile name={kindIcon(kind)} quiet={!kind.active} />
          <span className="min-w-0 font-semibold wrap-anywhere">{name}</span>
          {!kind.active && <Pill tone="neutral">{K.off}</Pill>}
        </span>
      </td>
      <td className={`${CELL} text-ink-2 max-sm:order-3 max-sm:basis-full`}>
        {t.hr.papers.audiences[kind.audience]}
      </td>
      <td className={`${CELL} max-sm:order-4 max-sm:basis-full`}>
        <Switch
          checked={isRequired(kind)}
          label={K.requiredOf.replace('{name}', name)}
          words={K.requiredWords}
          disabled={!canWrite}
          onCheckedChange={(required) => onRequire(kind, required)}
        />
      </td>
      <td className={`${CELL} max-sm:order-5 max-sm:basis-full`}>
        <span className="flex flex-wrap items-center gap-1.5 text-ink-2">
          <span aria-hidden="true" className={PHONE_LABEL}>
            {K.columns.reminders}
          </span>
          <Reminders texts={remindTexts(kind)} />
        </span>
      </td>
      <td className={`${CELL} text-ink-2 max-sm:order-6 max-sm:basis-full`}>
        <span aria-hidden="true" className={`${PHONE_LABEL} pe-1.5`}>
          {K.columns.keep}
        </span>
        {keepText(kind)}
      </td>
      <td className={`${CELL} text-end max-sm:order-2`}>
        {canWrite && (
          <IconButton label={K.edit.replace('{name}', name)} onClick={() => onEdit(kind)}>
            <Icon name="pencil" />
          </IconButton>
        )}
      </td>
    </tr>
  );
}
