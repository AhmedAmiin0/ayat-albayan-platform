import { Button, Icon, Pill, t } from '@ab/web-kit';
import { IconTile, kindIcon } from '@/features/people/staff/IconTile';
import { kindName } from '@/features/people/staff/records/PapersCard/paper-text';
import type { MissingRowProps } from './MissingRow.types';

const P = t.hr.file.papers;

/** A kind this person needs and nobody added yet. */
export function MissingRow({ kind, onTask }: MissingRowProps) {
  const name = kindName(kind);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule py-3">
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
        <IconTile name={kindIcon(kind)} tone="quiet" />
        <p className="min-w-0 font-semibold wrap-anywhere">{name}</p>
      </div>
      <div className="sm:w-36">
        <Pill tone="bad">
          <Icon name="x" className="size-3.5" />
          {P.missing}
        </Pill>
      </div>
      <div className="ms-auto flex justify-end sm:min-w-48">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onTask({ do: 'add', kindId: kind.id })}
        >
          {P.addMissing.replace('{name}', name)}
        </Button>
      </div>
    </li>
  );
}
