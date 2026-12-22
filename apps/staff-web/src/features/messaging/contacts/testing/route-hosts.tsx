import { useState } from 'react';
import type { ContactsBase, ContactsSearch } from '@/features/messaging/contacts/api';
import { ImportPage } from '@/features/messaging/contacts/import';
import { ContactsPage } from '@/features/messaging/contacts/list';

// Tests only: the route's search held in state, as the router holds it, with each change told.

export function ContactsHost(props: {
  base: ContactsBase;
  initial?: ContactsSearch;
  onSearch?: (next: ContactsSearch) => void;
}) {
  const [search, setSearch] = useState<ContactsSearch>(props.initial ?? {});
  const change = (next: ContactsSearch) => {
    setSearch(next);
    props.onSearch?.(next);
  };
  return <ContactsPage base={props.base} search={search} onSearch={change} />;
}

export function ImportHost(props: { initial?: string }) {
  const [id, setId] = useState<string | null>(props.initial ?? null);
  return <ImportPage importId={id} onImportId={(next) => setId(next ?? null)} />;
}
