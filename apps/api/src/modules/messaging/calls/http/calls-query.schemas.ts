import { z } from 'zod';

/**
 * The query as plain text values: the strict routes.list.query parse runs in the handler, after
 * the actor check, so the actor's 403/404 still wins over a bad query.
 */
export const callsQueryText = z.record(z.string(), z.unknown());

export type CallsQueryText = z.infer<typeof callsQueryText>;
