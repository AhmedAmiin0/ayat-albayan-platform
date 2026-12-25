import { paperKindName } from '@ab/shared';
import { FormAlert, Icon, IconButton, locale, Pill, Switch, t } from '@ab/web-kit';
import { CELL, PHONE_LABEL } from '@/features/people/staff/StaffTable';
import { IconTile, kindIcon } from '@/features/people/staff/IconTile';
import { keepText, remindTexts } from './kind-row.helpers';
import type { KindRowProps } from './KindRow.types';
import { Reminders } from './Reminders';

export function KindRow(props: KindRowProps) {
  const { kind, canWrite, isRequired, onRequire, error, onEdit } = props;
  const K = t.hr.paperKinds;
  const name = paperKindName(kind, locale);
  return (
    <tr>
      <td className={`${CELL} max-sm:order-1 max-sm:min-w-0 max-sm:flex-1`}>
        <span className="flex items-center gap-3">
          <IconTile name={kindIcon(kind)} tone={kind.active ? 'soft' : 'quiet'} />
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
        {error !== null && <FormAlert className="mt-2 max-sm:mb-2">{error}</FormAlert>}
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
