import { Checkbox } from '@ab/web-kit';
import type { ContactRowProps } from './ContactRow.types';
import { NameCell } from './NameCell';

/** One person: the pick box, the name with its masked number, channels, type, stage and tags. */
export function ContactRow({ base, view, onToggle }: ContactRowProps) {
  const TD = 'border-t border-rule px-3 py-2.5 align-middle';
  const CHIP =
    'inline-flex h-6 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap';
  return (
    <tr>
      <td className={TD}>
        <Checkbox
          label={view.pickLabel}
          labelHidden
          checked={view.picked}
          onCheckedChange={() => onToggle(view.row)}
        />
      </td>
      <td className={TD}>
        <NameCell base={base} id={view.id} name={view.name} line={view.line} />
      </td>
      <td className={TD}>
        <span className="flex flex-wrap gap-1">
          {view.channels.map((c) => (
            <span key={c.key} className={`${CHIP} bg-lapis-wash text-lapis`}>
              {c.label}
            </span>
          ))}
        </span>
      </td>
      <td className={TD}>{view.type}</td>
      <td className={TD}>{view.stage}</td>
      <td className={TD}>
        <span className="flex flex-wrap gap-1">
          {view.tags.map((tag) => (
            <span key={tag.id} style={tag.style} className={`${CHIP} text-ink`}>
              {tag.name}
            </span>
          ))}
        </span>
      </td>
      <td className={TD}>{view.owner}</td>
      <td className={`${TD} text-ink-2 tabular-nums`}>{view.last}</td>
    </tr>
  );
}
