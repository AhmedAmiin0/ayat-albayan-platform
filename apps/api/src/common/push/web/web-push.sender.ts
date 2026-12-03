import { errorMessage } from '@ab/core';
import { clipText, pushEndpointAllowed } from '@ab/shared';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import type { HttpFailure } from '@/common/infra/http/failure';
import { createHttp } from '@/common/infra/http/http';
import { encryptPayload } from './web-push.crypto';
import { liveSessions } from '@/common/push/dispatch/push.sessions';
import { PushSessionsRepo } from '@/common/push/dispatch/push-sessions.repo';
import { vapidAuthorization, type VapidKeys } from './web-push.vapid';

/** One POST to a push service; only the status is read. Injectable: tests stay off the network. */
export type WebPushTransport = (req: {
  url: string;
  headers: Record<string, string>;
  body: Buffer;
}) => Promise<{ status: number }>;
export const WEB_PUSH_TRANSPORT = Symbol('WEB_PUSH_TRANSPORT');
/** Read per send since integrations may change the keys; null means web push is off. */
export const WEB_PUSH_KEYS = Symbol('WEB_PUSH_KEYS');
export type WebPushKeysSource = () => VapidKeys | null;

/** What packages/web-kit/public/sw.js shows: a same-origin `url` opened on click; `tag` folds. */
export interface WebPushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** Push services keep an undelivered message this long (the browser was offline). */
const WEB_PUSH_TTL_S = 86_400;
const WEB_PUSH_BODY_MAX = 240;

const failed = (f: HttpFailure): Error => new Error(`${f.where}: ${f.kind}`);

/** The endpoint is the base (its path is the browser's token: never in a message), 10 s. */
const pushHttp = (endpoint: string) =>
  createHttp({
    name: 'web-push',
    base: () => endpoint,
    headers: () => Promise.resolve({}),
    timeoutMs: 10_000,
    // The allow-list is checked on the URL we were given only: never follow a redirect.
    redirect: 'manual',
    errorBody: 'omit',
    errors: { default: failed },
  });

/** One POST, the status only (GONE below reads it); the Buffer goes as a Uint8Array copy. */
export const fetchTransport: WebPushTransport = async ({ url, headers, body }) => {
  const raw = new Uint8Array(body);
  return { status: await pushHttp(url).status({ path: '', method: 'POST', headers, raw }) };
};

/**
 * The push service refuses this subscription for good: 404/410 gone, 400 malformed, 403 the VAPID
 * key does not match the one it was made with, 413 too large. 401 (our JWT) and 429/5xx are kept.
 */
const GONE: ReadonlySet<number> = new Set([400, 403, 404, 410, 413]);
const isSuccess = (status: number): boolean => status >= 200 && status < 300;

const clip = (text: string) => clipText(text, WEB_PUSH_BODY_MAX);

/**
 * Browser push (R-NOT-02): one encrypted POST per subscription of the profile bound to a live
 * session. Off (no call at all) until the three WEB_PUSH_* values are set. A GONE status: the row
 * is deleted; an endpoint off the allow-list is deleted unsent. Never throws.
 */
@Injectable()
export class WebPushSender {
  private readonly log = new Logger(WebPushSender.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(WEB_PUSH_TRANSPORT) private readonly transport: WebPushTransport,
    @Inject(WEB_PUSH_KEYS) private readonly keys: WebPushKeysSource,
  ) {}

  /** How many browsers accepted it. */
  async send(profileId: string, payload: WebPushPayload): Promise<number> {
    try {
      const keys = this.keys();
      if (!keys) return 0;
      const { data, error } = await this.db
        .from('web_push_subscriptions')
        .select('id, endpoint, p256dh, auth, session_id')
        .eq('profile_id', profileId);
      if (error) throw pgError(error);
      // Only browsers bound to a live session of this profile (migration 700; null = not re-bound).
      const live = await liveSessions(
        new PushSessionsRepo(this.db),
        data.map((s) => s.session_id),
      );
      const subs = data.filter((s) => s.session_id !== null && live.has(s.session_id));
      const body = Buffer.from(JSON.stringify({ ...payload, body: clip(payload.body) }));
      const sent = await Promise.allSettled(subs.map((sub) => this.one({ sub, keys, body })));
      return sent.filter((r) => r.status === 'fulfilled' && r.value).length;
    } catch (e) {
      this.log.warn(
        `web push to ${profileId} failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      return 0;
    }
  }

  private async one(input: {
    sub: { id: string; endpoint: string; p256dh: string; auth: string };
    keys: VapidKeys;
    body: Buffer;
  }): Promise<boolean> {
    const { sub } = input;
    if (!pushEndpointAllowed(sub.endpoint)) return this.drop(sub.id, false);
    try {
      const res = await this.transport({
        url: sub.endpoint,
        headers: {
          authorization: await vapidAuthorization(sub.endpoint, input.keys),
          'content-encoding': 'aes128gcm',
          'content-type': 'application/octet-stream',
          ttl: String(WEB_PUSH_TTL_S),
          urgency: 'normal',
        },
        body: encryptPayload(input.body, { p256dh: sub.p256dh, auth: sub.auth }),
      });
      if (GONE.has(res.status)) return await this.drop(sub.id, false);
      if (isSuccess(res.status)) return true;
      this.log.warn(`web push HTTP ${res.status} (subscription ${sub.id} kept)`);
    } catch (e) {
      this.log.warn(`web push to subscription ${sub.id} failed: ${errorMessage(e)}`);
    }
    return false;
  }

  private async drop(id: string, result: boolean): Promise<boolean> {
    const { error } = await this.db.from('web_push_subscriptions').delete().eq('id', id);
    if (error) this.log.warn(`dropping web push subscription ${id} failed: ${error.message}`);
    return result;
  }
}
