import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { contactErrorText, useContactsOn, useCrmWrite } from '@/features/messaging/contacts/api';
import type { Archivable, CatalogAsk } from './catalog.types';

/** One catalogue page (tags or fields) behind its key: the list, archive, and its dialog. */
export function useCatalogPage<T extends Archivable>(ask: CatalogAsk<T>) {
  const { can } = usePermissions();
  const shown = useContactsOn() && can(ask.key);
  const query = useQuery({ ...ask.query, enabled: shown });
  const edit = useCrmWrite(ask.edit);
  const [editing, setEditing] = useState<{ item: T | null } | null>(null);
  const on = {
    edit: (item: T) => setEditing({ item }),
    archive: (item: T) => edit.mutate({ id: item.id, patch: { archived: !item.archived } }),
  };
  const { words } = ask;
  return {
    shown,
    frame: {
      title: words.title,
      subtitle: words.subtitle,
      addLabel: words.add,
      onAdd: () => setEditing({ item: null }),
      query,
      hint: words.archiveHint,
      empty: words.empty,
      rows: (query.data?.items ?? []).map((row) => ({ id: row.id, item: ask.item(row, on) })),
      error: contactErrorText(edit.error),
    },
    editing,
    close: () => setEditing(null),
  };
}
