import { ConflictRow } from '@/features/platform/settings/values/conflicts/ConflictRow';
import { DefaultCell, LastCell } from '@/features/platform/settings/values/cells/InfoCells';
import { NameCell } from '@/features/platform/settings/values/cells/NameCell';
import { defaultNote, defaultText } from '@/features/platform/settings/values/lib/value-format';
import {
  cellClass,
  headClass,
  rowClass,
  sideCellClass,
} from '@/features/platform/settings/values/rows/row-classes';
import { RowAction } from './RowAction';
import { RowValue } from './RowValue';
import type { SettingValueRowProps } from './SettingValueRow.types';
import { useSettingValueRow } from './use-setting-value-row';

/**
 * One settings row on the desktop table: an inline editor for an editable key (and only with
 * settings.write), else the value as text (a module-owned key also links to its page).
 */
export function SettingValueRow(props: SettingValueRowProps) {
  const row = useSettingValueRow(props);
  return (
    <>
      <tr aria-busy={row.busy} className={rowClass(row.dirty)}>
        <th scope="row" abbr={row.words.label} className={headClass(row.dirty)}>
          <NameCell
            label={row.words.label}
            labelId={row.ids.label}
            hint={row.hint}
            onDescribe={row.describe}
            settingKey={props.settingKey}
            modified={row.modified}
            groupName={props.groupName}
          />
        </th>
        <td className={cellClass}>
          <RowValue
            settingKey={props.settingKey}
            ids={row.ids}
            editable={row.editable}
            owned={row.owned}
            moved={row.moved}
            stored={row.stored}
          />
        </td>
        <td className={sideCellClass}>
          <DefaultCell
            text={defaultText(props.settingKey)}
            note={defaultNote(props.settingKey)}
            noteId={row.ids.bounds}
          />
        </td>
        <td className={sideCellClass}>
          <LastCell meta={row.meta} unsavedWas={row.unsavedWas} />
        </td>
        <td className={cellClass}>
          <RowAction
            settingKey={props.settingKey}
            label={row.words.label}
            editable={row.editable}
          />
        </td>
      </tr>
      <ConflictRow settingKey={props.settingKey} cols={5} />
    </>
  );
}
