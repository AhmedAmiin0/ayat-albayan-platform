import { Button, Icon, Pill, t } from '@ab/web-kit';
import { IconTile, kindIcon } from '@/features/people/staff/IconTile';
import { kindName } from '@/features/people/staff/records/PapersCard/paper-text';
import type { MissingRowProps } from './MissingRow.types';

/** A kind this person needs and nobody added yet. */
export function MissingRow({ kind, canAdd, onTask }: MissingRowProps) {
  const name = kindName(kind);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule py-3">
      <div className="flex min-w-0 grow basis-full items-center gap-3 sm:basis-36">
        <IconTile name={kindIcon(kind)} tone="quiet" />
        <p className="min-w-0 font-semibold wrap-anywhere">{name}</p>
      </div>
      <div className="sm:min-w-32">
        <Pill tone="bad">
          <Icon name="x" className="size-3.5" />
          {t.hr.file.papers.missing}
        </Pill>
      </div>
      <div className="ms-auto flex justify-end sm:min-w-48">
        {canAdd && (
          <Button
            size="sm"
            variant="secondary"
            aria-label={t.hr.file.papers.addMissing.replace('{name}', name)}
            onClick={() => onTask({ do: 'add', kindId: kind.id })}
          >
            {t.hr.file.papers.addShort}
          </Button>
        )}
      </div>
    </li>
  );
}
