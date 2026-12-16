import type { LineCheckView } from '@ab/shared';
import type { WaLine, WaProvider } from '@ab/catalog';
import type { Env, MetaLineEnv } from '@/config/env/env';
import { chatEnv, metaNotifications } from '@/config/env/whatsapp/env.meta';
import type { FetchLike, GraphConn } from '@/modules/messaging/whatsapp/drivers/meta/graph';

// Preflight for the switch to Meta (docs/19): booleans only; a crm line does one read-only GET.

type Apps = NonNullable<LineCheckView['subscribed_apps']>;
type MetaReady = NonNullable<LineCheckView['meta_ready']>;

interface ReadyContext {
  env: Env;
  line: WaLine;
  fetch: FetchLike;
  timeoutMs: number;
  /** GET /{waba}/subscribed_apps (lines.check.ts appsOf). */
  apps: (conn: GraphConn) => Promise<Apps>;
}

/** The line's app among the WABA's subscribed apps; no app id: any app; null = not known. */
export function appSubscribed(apps: Apps | null, appId: string | null): boolean | null {
  if (apps === null) return null;
  return appId === null ? apps.length > 0 : apps.some((a) => a.id === appId);
}

/** The webhook verifies either line with either app secret (appSecrets), so chat may share one. */
const SECRET: Record<WaLine, (env: Env) => string | undefined> = {
  notifications: (env) => env.WA_APP_SECRET,
  chat: (env) => env.WA_CHAT_APP_SECRET ?? env.WA_APP_SECRET,
};

const METAS: Record<WaLine, (env: Env, base: string | undefined) => MetaLineEnv | null> = {
  notifications: metaNotifications,
  chat: chatEnv,
};

function ready(ctx: ReadyContext, app_subscribed: boolean | null): MetaReady {
  const app_secret = SECRET[ctx.line](ctx.env) !== undefined;
  return { app_secret, verify_token: ctx.env.WA_VERIFY_TOKEN !== undefined, app_subscribed };
}

/** A crm or kapso line's Meta ids (WA_* beside its own): app subscribed; null = unset / failed. */
async function preflight(ctx: ReadyContext): Promise<boolean | null> {
  const env = METAS[ctx.line](ctx.env, ctx.env.WA_API_BASE?.replace(/\/+$/, ''));
  if (!env) return null;
  const conn: GraphConn = { env, fetch: ctx.fetch, timeoutMs: ctx.timeoutMs };
  const apps = await ctx.apps(conn).catch(() => null);
  return appSubscribed(apps, env.appId ?? null);
}

type WithReady = (view: LineCheckView, ctx: ReadyContext) => Promise<LineCheckView>;

const onMeta: WithReady = (view, ctx) => {
  const subscribed = appSubscribed(view.subscribed_apps, view.app_id);
  return Promise.resolve({ ...view, meta_ready: ready(ctx, subscribed) });
};

const beforeMeta: WithReady = async (view, ctx) => ({
  ...view,
  meta_ready: ready(ctx, await preflight(ctx)),
});

/** Per driver: a crm or kapso line is checked against the Meta app it will move to. */
const READY: Record<WaProvider, WithReady> = {
  meta: onMeta,
  crm: beforeMeta,
  kapso: beforeMeta,
  evolution: (view) => Promise.resolve(view),
};

/** An unconfigured line shows nothing more (every field null). */
export const withMetaReady: WithReady = async (view, ctx) =>
  view.configured ? READY[view.provider](view, ctx) : view;
