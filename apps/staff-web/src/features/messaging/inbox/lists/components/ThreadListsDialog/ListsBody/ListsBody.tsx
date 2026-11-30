import { FormAlert, t } from '@ab/web-kit';
import { ListOption } from './ListOption';
import type { ListsBodyProps } from './ListsBody.types';

const L = t.inbox.lists;

/** Every list with a checkbox, or why there is none to show. */
export function ListsBody({ lists, member, onToggle }: ListsBodyProps) {
  return (
    <>
      {lists.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
      {lists.isError && <FormAlert>{L.loadError}</FormAlert>}
      {lists.data?.length === 0 && <p className="text-sm text-ink-3">{L.none}</p>}
      {lists.data && lists.data.length > 0 && (
        <ul aria-label={L.title} className="grid gap-1">
          {lists.data.map((l) => (
            <ListOption key={l.id} list={l} checked={member.has(l.id)} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </>
  );
}
