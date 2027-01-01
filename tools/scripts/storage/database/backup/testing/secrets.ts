// Invented values in the places where the real ones would stand, and the check that none of them
// reached the log: every log of the repository is public.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

export const DB_URL = 'postgresql://person.ref:s3cret-pass@db.example.com:5432/postgres';
/** The owner's public keys, where the scripts find them by themselves. */
export const OWNER_KEYS = fileURLToPath(new URL('../../owner-keys.txt', import.meta.url));
export const STORE_URL = 'https://account-id.store.example.com';
const STORE_KEY_ID = 'copy-key-id';
const STORE_KEY = 'top-s3cret-value';
export const WATCH_URL = 'https://watcher.example.com/watch-id';
export const VAULT_VALUE = 'vault-v4lue';

/** What put.sh gets from its step when everything is set. */
export const STORE_SET = {
  STORE: 'MinIO',
  STORE_SETTINGS: 'BACKUP_MINIO',
  STORE_URL,
  STORE_BUCKET: 'db-backups',
  STORE_REGION: 'us-east-1',
  AWS_ACCESS_KEY_ID: STORE_KEY_ID,
  AWS_SECRET_ACCESS_KEY: STORE_KEY,
};

const SECRETS = [DB_URL, STORE_URL, STORE_KEY_ID, STORE_KEY, WATCH_URL, VAULT_VALUE];
const PARTS = ['s3cret', 'person.ref', 'example.com', 'account-id', 'watch-id'];

/** The stand-in's body for a program that fails and names everything it knows, on both outputs. */
export const TELLTALE = SECRETS.map((value) => `echo 'error: ${value}'; echo 'error: ${value}' >&2`)
  .concat('exit 1')
  .join('\n');

export function assertNothingLeaked(log: string): void {
  for (const value of [...SECRETS, ...PARTS])
    assert.ok(!log.includes(value), `the log carries ${value}:\n${log}`);
}
