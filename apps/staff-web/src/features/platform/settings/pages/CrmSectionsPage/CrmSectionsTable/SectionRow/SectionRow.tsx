import { Switch, t } from '@ab/web-kit';
import { SourceCell } from '@/features/sales/pipeline';
import { CELL, stateWords } from './section-row';
import type { SectionRowProps } from './SectionRow.types';

/**
 * One section: its name and what it adds, its switch with the state in words, its extra; the
 * pipeline's extra is its stage source.
 */
export function SectionRow({ row, actions }: SectionRowProps) {
  const words = t.crmSections.rows[row.section];
  const disabled = row.locked || !actions.canWrite || actions.saving !== null;
  return (
    <tr>
      <th scope="row" className={`${CELL} font-normal`}>
        <span className="block font-semibold text-ink">{words.name}</span>
        <span className="block text-xs text-ink-2">{words.desc}</span>
      </th>
      <td className={CELL}>
        <Switch
          checked={row.on}
          label={words.name}
          words={stateWords(row)}
          disabled={disabled}
          onCheckedChange={(on) => actions.onToggle(row.section, on)}
        />
      </td>
      <td className={`${CELL} text-xs text-ink-2`}>
        {row.section === 'pipeline' ? (
          <SourceCell on={row.on} canWrite={actions.canWrite} extra={words.extra} />
        ) : (
          words.extra
        )}
      </td>
    </tr>
  );
}
