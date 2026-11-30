import { FormAlert, t } from '@ab/web-kit';
import { ListOption } from './ListOption';
import type { ListsBodyProps } from './ListsBody.types';

/** Every list with a checkbox, or why there is none to show. */
export function ListsBody({ lists, member, onToggle }: ListsBodyProps) {
  return (
    <>
      {lists.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
      {lists.isError && <FormAlert>{t.inbox.lists.loadError}</FormAlert>}
      {lists.data?.length === 0 && <p className="text-sm text-ink-3">{t.inbox.lists.none}</p>}
      {lists.data && lists.data.length > 0 && (
        <ul aria-label={t.inbox.lists.title} className="grid gap-1">
          {lists.data.map((l) => (
            <ListOption key={l.id} list={l} checked={member.has(l.id)} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </>
  );
}
