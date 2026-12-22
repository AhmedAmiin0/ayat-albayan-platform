// An in-memory stand-in for the Nest API behind @/lib/api, for the multi-screen flow tests.
// Handlers match "METHOD /path/:param"; every call is recorded; an unknown route rejects loudly.

import { parseResponse, sendParts, type ApiRequest } from '@ab/client-core';
import type { z } from 'zod';

const parsed = (answer: unknown, at: { schema?: z.ZodType | undefined; url: string }): unknown =>
  at.schema === undefined ? answer : parseResponse(at.schema, answer, at.url);

interface Req {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
}
type Handler = (req: Req) => unknown;
interface Call {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

const split = (url: string) => {
  const [path = '', qs = ''] = url.split('?');
  const query: Record<string, string> = {};
  for (const pair of qs.split('&').filter(Boolean)) {
    const [k = '', v = ''] = pair.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v);
  }
  return { path, query };
};

function match(pattern: string, path: string): Record<string, string> | null {
  const want = pattern.split('/');
  const got = path.split('/');
  if (want.length !== got.length) return null;
  const params: Record<string, string> = {};
  for (const [i, part] of want.entries()) {
    const seg = got[i] ?? '';
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(seg);
    else if (part !== seg) return null;
  }
  return params;
}

export class FakeBackend {
  readonly calls: Call[] = [];
  /** Receipt files that reached Storage (the supabase stub records them). */
  readonly uploads: { bucket: string; path: string }[] = [];
  private readonly handlers: [string, Handler][] = [];
  private readonly failures = new Map<string, Error[]>();

  on(route: string, handler: Handler): this {
    this.handlers.unshift([route, handler]);
    return this;
  }

  /** Does the test answer `route` itself (an `on` handler)? */
  handles(route: string): boolean {
    return this.handlers.some(([r]) => r === route);
  }

  /** Answers `route` only when no `on` handler matches (a default the test can override). */
  fallback(route: string, handler: Handler): this {
    this.handlers.push([route, handler]);
    return this;
  }

  /** The next `route` call rejects with `error` (then it behaves normally again). */
  failOnce(route: string, error: Error): this {
    this.failures.set(route, [...(this.failures.get(route) ?? []), error]);
    return this;
  }

  /** Calls of one route, e.g. sent('POST /payments'). */
  sent(route: string): Call[] {
    const [method = '', pattern = ''] = route.split(' ');
    return this.calls.filter((c) => c.method === method && match(pattern, c.path) !== null);
  }

  async handle(method: string, url: string, body?: unknown): Promise<unknown> {
    const { path, query } = split(url);
    this.calls.push({ method, path, query, body });
    const found = this.routeOf(method, path);
    if (!found) throw new Error(`fake backend: unexpected ${method} ${url}`);
    const failure = this.failures.get(found.route)?.shift();
    if (failure) throw failure;
    return found.handler({ method, path, params: found.params, query, body });
  }

  /** The first handler whose method and path pattern match, with the path's params. */
  private routeOf(method: string, path: string) {
    for (const [route, handler] of this.handlers) {
      const [m = '', pattern = ''] = route.split(' ');
      const params = m === method ? match(pattern, path) : null;
      if (params) return { route, handler, params };
    }
    return null;
  }

  /** Like the real client: a `schema` parses the answer, so fixtures must keep the contract. */
  fetch = async (url: string, schema?: z.ZodType): Promise<unknown> =>
    parsed(await this.handle('GET', url), { schema, url });

  send = async (method: string, url: string, arg?: unknown): Promise<unknown> => {
    const { body, schema } = sendParts(arg);
    return parsed(await this.handle(method, url, body), { schema, url });
  };

  /** call()'s one request, answered like fetch (GET) or send (any other method). */
  request = async ({ method = 'GET', path, body, schema }: ApiRequest): Promise<unknown> =>
    parsed(await this.handle(method, path, body), { schema, url: path });
}

let active = new FakeBackend();
export const setBackend = (backend: FakeBackend): void => {
  active = backend;
};
export const currentBackend = (): FakeBackend => active;
