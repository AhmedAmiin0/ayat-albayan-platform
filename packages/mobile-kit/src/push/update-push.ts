import { appUpdatePushKindSchema } from '@ab/catalog';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

const updatePush = z.object({ kind: appUpdatePushKindSchema });

const isUpdatePush = (data: unknown): boolean => updatePush.safeParse(data).success;

/**
 * An update push, received or tapped: the public settings are cached for minutes, so they are
 * read again now and the update cover shows at once.
 */
export function refreshOnUpdatePush(client: QueryClient, data: unknown): void {
  if (isUpdatePush(data)) void client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY });
}
