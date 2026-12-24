import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { SeedUser } from '../core/db';
import type { SetClient } from './database-set.types';

// Our own database set (deploy/database): only its workflow names the file with the keys, so the
// specs of the set are skipped wherever the provider's local tool starts the database.

const FILE = process.env.SUPABASE_STATUS_FILE;

export const SET = Boolean(FILE);

const statusSchema = z.object({
  API_URL: z.url(),
  ANON_KEY: z.string().min(1),
  SERVICE_ROLE_KEY: z.string().min(1),
});

export const setStatus = (): z.infer<typeof statusSchema> =>
  statusSchema.parse(JSON.parse(readFileSync(FILE ?? '', 'utf8')));

/** A client as the apps have it: the public key, nobody signed in. */
export function publicClient() {
  const { API_URL, ANON_KEY } = setStatus();
  const auth = { persistSession: false, autoRefreshToken: false };
  return createClient(API_URL, ANON_KEY, { auth });
}

export async function signedIn(user: SeedUser): Promise<SetClient> {
  const client = publicClient();
  const { error } = await client.auth.signInWithPassword(user);
  if (error) throw error;
  // The join carries this token: the rules of the live part read who asks from it.
  await client.realtime.setAuth();
  return client;
}

/** The first answer to a join: SUBSCRIBED, or CHANNEL_ERROR with the reason of the server. */
export async function joined(channel: RealtimeChannel): Promise<string> {
  return new Promise((resolve) => {
    channel.subscribe((status, error) => resolve(error ? `${status}: ${error.message}` : status));
  });
}

/** For row changes: a join is answered before the database listens, a row written then is lost. */
export async function listening(channel: RealtimeChannel): Promise<string> {
  const ready = new Promise<string>((resolve) => {
    channel.on('system', {}, (event: unknown) => {
      const read = z.object({ extension: z.literal('postgres_changes'), status: z.string() });
      const { success, data } = read.safeParse(event);
      if (success) resolve(data.status);
    });
  });
  const answer = await joined(channel);
  return answer === 'SUBSCRIBED' ? ready : answer;
}
