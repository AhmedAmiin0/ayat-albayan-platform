import { DbTimeoutError } from '@/common/db/db-timeout';

/** Database work: PostgREST (tables, RPCs) and Auth. Storage moves files: no deadline. */
const DB_PATHS = ['/rest/v1/', '/auth/v1/'];

const urlOf = (input: string | URL | Request): string =>
  input instanceof Request ? input.url : String(input);

const isDbCall = (input: string | URL | Request): boolean => {
  const path = new URL(urlOf(input)).pathname;
  return DB_PATHS.some((p) => path.startsWith(p));
};

/** The fetch signature (supabase-js's `global.fetch`). */
export type FetchLike = typeof fetch;

interface TimedFetchOptions {
  ms: number;
  /** The real fetch (tests pass a slow or fast fake). */
  base?: FetchLike;
}

/** supabase-js's global fetch: a database call past `ms` fails with DbTimeoutError, never hangs. */
export function timedFetch({ ms, base = fetch }: TimedFetchOptions): FetchLike {
  return (input, init) => {
    if (!isDbCall(input)) return base(input, init);
    const deadline = AbortSignal.timeout(ms);
    const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
    return base(input, { ...init, signal }).catch((e: unknown) => {
      throw deadline.aborted ? new DbTimeoutError(ms) : e;
    });
  };
}

interface RowsFetchOptions {
  /** SUPABASE_ROWS_URL, an origin; unset = `base` itself. */
  rowsUrl?: string;
  base?: FetchLike;
}

const movedTo = (origin: string, input: string | URL | Request): string | Request => {
  const { pathname, search } = new URL(urlOf(input));
  const address = `${origin}${pathname}${search}`;
  return input instanceof Request ? new Request(address, input) : address;
};

/**
 * Database calls at an inner address. The client itself keeps the public one: it builds Storage
 * links from its own address, and a family could not open an inner link.
 */
export function rowsFetch({ rowsUrl, base = fetch }: RowsFetchOptions): FetchLike {
  if (rowsUrl === undefined) return base;
  return (input, init) => base(isDbCall(input) ? movedTo(rowsUrl, input) : input, init);
}
