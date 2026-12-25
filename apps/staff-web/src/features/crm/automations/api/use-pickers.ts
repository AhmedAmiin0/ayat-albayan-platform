import {
  crmContactPeopleQuery,
  crmContactsCalls,
  crmContactsCatalogCalls,
  crmTagsQuery,
} from '@ab/client-core';
import { call } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { numbersQuery } from '@/features/messaging/numbers';
import { templatesQuery } from '@/features/messaging/templates';
import type { PickOption } from './pickers.types';

const catalog = crmContactsCatalogCalls(call);
const people = crmContactsCalls(call);

/** Live tags (the contacts section's list; empty while it is off). */
export function useTagOptions(): PickOption[] {
  const items = useQuery(crmTagsQuery(catalog)).data?.items ?? [];
  return items.filter((tag) => !tag.archived).map((tag) => ({ value: tag.id, label: tag.name }));
}

/** The people a chat may be assigned to. */
export function usePeopleOptions(): PickOption[] {
  return (useQuery(crmContactPeopleQuery(people)).data?.items ?? []).map((p) => ({
    value: p.id,
    label: p.name,
  }));
}

/** Approved chat-line templates; the server checks the rest at publish and at the send. */
export function useTemplateOptions(): PickOption[] {
  const rows = useQuery(templatesQuery).data ?? [];
  return rows
    .filter((row) => row.status === 'approved' && row.line === 'chat')
    .map((row) => ({ value: row.key, label: row.key }));
}

/** The academy's WhatsApp numbers a message may leave from. */
export function useNumberOptions(): PickOption[] {
  const rows = useQuery(numbersQuery).data ?? [];
  return rows.map((n) => ({ value: n.id, label: n.label }));
}
