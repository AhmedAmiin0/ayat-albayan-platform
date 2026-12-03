import { z } from 'zod';

const listChoice = z.object({ list: z.string() });

/** The active list's id, or null for every other choice of the chips row. */
export const listOf = (choice: unknown): string | null =>
  listChoice.safeParse(choice).data?.list ?? null;

interface GoneInput {
  listId: string | null;
  allowed: boolean;
  loaded: boolean;
  ids: readonly string[];
}

/** The active list can no longer show: lists are not allowed, or the loaded lists lack it. */
export const isGoneList = ({ listId, allowed, loaded, ids }: GoneInput): boolean =>
  listId !== null && (!allowed || (loaded && !ids.includes(listId)));
