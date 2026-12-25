import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';

const configSchema = z.object({ default: z.object({ mutate: z.array(z.string()) }) });

export const configOf = (workspace: string): string => join(workspace, 'stryker.config.mjs');

/** The files a workspace's mutation set-up names, as patterns (a leading `!` leaves out). */
export async function patternsOf(workspace: string): Promise<string[]> {
  const loaded: unknown = await import(pathToFileURL(configOf(workspace)).href);
  return configSchema.parse(loaded).default.mutate;
}
