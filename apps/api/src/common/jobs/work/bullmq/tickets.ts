import { z } from 'zod';
import type { WorkDue } from '@/common/jobs/work/work.schemas';
import type { Ticket } from './ticket-store.port';

const ticketData = z.strictObject({ item: z.int().positive() });

/** `kinds`: the most important first. */
export const ticketsOf = (due: readonly WorkDue[], kinds: readonly string[]): Ticket[] =>
  due.map(({ id, kind, tries }) => ({
    id: `w-${String(id)}-${String(tries)}`,
    data: { item: id },
    rank: kinds.indexOf(kind) + 1,
  }));

export const itemOf = (data: unknown): number => ticketData.parse(data).item;
