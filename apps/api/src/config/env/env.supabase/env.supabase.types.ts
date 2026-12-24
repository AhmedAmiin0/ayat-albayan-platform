/** The database client's address and key. */
export interface ServerDb {
  /** The public address: Storage and its links, realtime. */
  url: string;
  key: string;
  /** Where the api's own row and sign-in calls go; unset = `url`. */
  rowsUrl?: string;
}

/** The isolated client that checks a typed password. */
export interface SignInEnv {
  supabaseUrl: string;
  signInKey: string;
}

/** The first one signs; every one is accepted. */
export type Secrets = readonly [string, ...string[]];
