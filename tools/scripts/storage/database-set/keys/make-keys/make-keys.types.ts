import type { LocalStatus } from '../../../../env/local-status/index.ts';

/** Where this machine reaches the set. */
export interface SetAddress {
  readonly api: string;
  readonly database: number;
  /** The gateway in the private network of the set: the api's own way to rows. */
  readonly inside: string;
}

export interface SetKeys {
  /** Every line of keys.env, as compose.yml names it. */
  readonly env: Readonly<Record<string, string>>;
  /** The five fields that `supabase status -o json` gives for a local database. */
  readonly status: LocalStatus;
  /** The same database with no token of the old kind; the shared secret is still there. */
  readonly newStatus: LocalStatus;
  /** Every value that no log may show. */
  readonly secrets: readonly string[];
}
