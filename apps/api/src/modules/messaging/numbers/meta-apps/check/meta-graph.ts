import type { MetaTokenInfo } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import type { ErrorTable } from '@/common/infra/http/errors';
import type { FetchLike, HttpFailure } from '@/common/infra/http/failure';
import { createHttp } from '@/common/infra/http/http';
import type { Http } from '@/common/infra/http/http.types';
import type { GraphTarget, PhoneStatus, PhoneTarget } from './check.types';
import { debugTokenSchema, phoneStatusSchema } from './meta-graph.schemas';
import { tokenInfo } from './token-info';

const PHONE_FIELDS = 'status,quality_rating';
const failed = (f: HttpFailure): Error => new Error(`meta graph ${f.kind} at ${f.where}`);
/** The body is dropped: Meta's error text is not needed and is never logged. */
const ERRORS: ErrorTable<Error> = { default: failed };

/**
 * Read-only Graph calls of the Meta apps admin and the token-expiry job, on the shared outbound
 * client (docs/36). A failure is null, never a throw. The token rides only in the bearer header
 * (debug_token's input_token is the same token), and a redirect is refused so the header never
 * leaves Graph; no log carries the query (http-timing logs the path only).
 */
@Injectable()
export class MetaGraph {
  private readonly log = new Logger(MetaGraph.name);
  /** Absent: the shared client's runtime fetch; a fake in tests. */
  fetch: FetchLike | undefined = undefined;
  timeoutMs = 8_000;

  token(t: GraphTarget): Promise<MetaTokenInfo | null> {
    const query = { input_token: t.token };
    const call = this.http(t).json({ path: 'debug_token', query, schema: debugTokenSchema });
    return this.quietly(call.then(tokenInfo));
  }

  phone(t: PhoneTarget): Promise<PhoneStatus | null> {
    const path = encodeURIComponent(t.phoneNumberId);
    const query = { fields: PHONE_FIELDS };
    const call = this.http(t).json({ path, query, schema: phoneStatusSchema });
    const status = call.then((p) => ({
      status: p.status ?? null,
      quality_rating: p.quality_rating ?? null,
    }));
    return this.quietly(status);
  }

  private http(t: GraphTarget): Http {
    return createHttp({
      name: 'meta app',
      base: () => `${t.base.replace(/\/+$/, '')}/${t.version}`,
      headers: () => Promise.resolve({ authorization: `Bearer ${t.token}` }),
      timeoutMs: this.timeoutMs,
      redirect: 'error',
      errorBody: 'omit',
      errors: ERRORS,
      fetch: this.fetch,
    });
  }

  private async quietly<T>(call: Promise<T>): Promise<T | null> {
    try {
      return await call;
    } catch (e) {
      this.log.warn(`graph read failed: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }
}
