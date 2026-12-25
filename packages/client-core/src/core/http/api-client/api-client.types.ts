import type { z } from 'zod';
import type { StallStage } from '../deadline';

export type SendMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestMethod = 'GET' | SendMethod;

/** One request to the API (docs/62 part 3 §3b); `body` is sent as JSON when given. */
export interface ApiRequest {
  method?: RequestMethod | undefined;
  path: string;
  body?: unknown;
  schema?: z.ZodType | undefined;
  signal?: AbortSignal | null | undefined;
  headers?: HeadersInit | undefined;
}

/** A kit's read deadline around one send; `init` carries the method and the caller signal. */
export type ReadBound = (
  send: (init: RequestInit) => Promise<unknown>,
  init: RequestInit,
  path: string,
) => Promise<unknown>;

/** A request whose answer is parsed with `schema`. */
export type SchemaRequest<S extends z.ZodType> = ApiRequest & { schema: S };

/** What call() needs from an api client: its one request. */
export interface Requester {
  request<S extends z.ZodType>(request: SchemaRequest<S>): Promise<z.output<S>>;
  request<T = unknown>(request: ApiRequest): Promise<T>;
}

/** What an app injects: where the API lives, the session token and its client tag (docs/26 §2f). */
export interface ApiClientOptions {
  /** The API origin, read on every call (tests and env switches). */
  baseUrl: () => string;
  /** The current access token, or null when signed out. */
  accessToken: () => Promise<string | null>;
  /** `web/<build>` or `mobile/<build>`. */
  clientTag: () => string;
  /** What this app can do that others cannot, on every request (`x-ab-engines`). Default: none. */
  headers?: Readonly<Record<string, string>>;
  /** The transport; mobile wraps fetch to report reachability. Default: global fetch. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /** Sent on every request; 'include' keeps a cookie the API sets on another origin. */
  credentials?: RequestCredentials;
  /** A write passed its deadline (mobile tells its connection state). Default: nothing. */
  onStall?: (stage: StallStage) => void;
}

/** A file the API sent: its bytes and the response headers (Content-Disposition…). */
export interface ApiBlob {
  blob: Blob;
  headers: Headers;
}

/** Files (CSV exports): what createApiClient adds to the JSON calls. */
export interface BlobClient {
  apiBlob(path: string, init?: RequestInit): Promise<ApiBlob>;
}
