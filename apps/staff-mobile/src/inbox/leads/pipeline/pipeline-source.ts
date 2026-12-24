import { apiErrorCode, crmPipelineKeys } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import type { QueryClient } from '@tanstack/react-query';
import type { PipelineAccess, SourceWatch } from './pipeline.types';

/** The lead statuses are read: the key, on, and lead statuses as the source. */
export const readsLeads = (a: PipelineAccess): boolean => a.read && !a.custom;

/** Deals are read: the key and contacts.read, on, and custom pipelines as the source. */
export const readsDeals = (a: PipelineAccess): boolean => a.read && a.contacts && a.custom;

/** 409 source_changed: the other source is in use now (someone switched it meanwhile). */
export const sourceChanged = (error: unknown): boolean => apiErrorCode(error) === 'source_changed';

/**
 * The public config again, so the view follows the source, and every pipeline read marked stale
 * without asking again: the view of the new source reads its own on mount, and asking the old
 * source again would be refused again, round after round, while the config still names it.
 */
export async function reloadSource(client: QueryClient): Promise<void> {
  await client.invalidateQueries({ queryKey: crmPipelineKeys.all(), refetchType: 'none' });
  await client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY });
}

/** A read whose failure is shown to the source watch before the query sees it. */
export const watched =
  <C, R>(read: (ctx: C) => Promise<R>, watch: SourceWatch) =>
  async (ctx: C): Promise<R> => {
    try {
      return await read(ctx);
    } catch (error) {
      watch(error);
      throw error;
    }
  };
