import type { AuthUser } from '@/common/auth/verify-token';
import { errorMeta } from './activity.error';
import { entityOf, fieldNames, responseId } from './activity.route';
import type { ActivityInsert } from './activity.writer';

/** The parts of the Fastify request the activity log reads (headers: user-agent only). */
export interface ActivityRequest {
  method: string;
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  params?: unknown;
  body?: unknown;
  user?: AuthUser;
  /** Fastify's matched route PATTERN ('/students/:id'), never the raw URL. */
  routeOptions?: { url?: string };
}

export interface EntryInput {
  req: ActivityRequest;
  route: string;
  action: string;
  status: number;
  durationMs: number;
  /** The handler's response (only its `id` is read, for creates). */
  response?: unknown;
  /** What the handler threw; read only for a 4xx/5xx (its code, never its message). */
  error?: unknown;
}

const UA_MAX = 200;
const IP = /^[0-9A-Fa-f:.]{2,45}$/;
const TOO_MANY = 429;

function userAgent(req: ActivityRequest): string | null {
  const ua = req.headers['user-agent'];
  return typeof ua === 'string' && ua !== '' ? ua.slice(0, UA_MAX) : null;
}

/** The actor's role: their profile role, 'public' without a login, 'unknown' without a profile. */
function role(user: AuthUser | undefined): string {
  if (!user) return 'public';
  return user.role ?? 'unknown';
}

const clientIp = (ip: string | undefined): string | null => (ip && IP.test(ip) ? ip : null);

const refusal = ({ status, error }: EntryInput) =>
  status >= 400 && error !== undefined ? errorMeta(error) : {};

/**
 * One activity_log row, or null when not worth a row: a throttled (429) call without a login, so a
 * flood against a public endpoint cannot flood the log. Body values never leave this function:
 * only the top-level field names (meta.fields) and a created row's `id`.
 */
export function toEntry(input: EntryInput): ActivityInsert | null {
  const { req, route, status } = input;
  const method = req.method.toUpperCase();
  if (!req.user && status === TOO_MANY) return null;
  return {
    actor_id: req.user?.id ?? null,
    actor_role: role(req.user),
    action: input.action,
    method,
    route: route.slice(0, 200),
    ...refOf(input, method),
    status,
    duration_ms: Math.max(0, Math.round(input.durationMs)),
    ip: clientIp(req.ip),
    user_agent: userAgent(req),
    meta: metaOf(input, method),
  };
}

function refOf(input: EntryInput, method: string): Pick<ActivityInsert, 'entity' | 'entity_id'> {
  const ref = entityOf(input.route, input.req.params);
  const created = method === 'POST' && input.status < 400 ? responseId(input.response) : null;
  return { entity: ref.entity?.slice(0, 60) ?? null, entity_id: ref.entityId ?? created };
}

function metaOf(input: EntryInput, method: string): ActivityInsert['meta'] {
  const fields = method === 'DELETE' ? [] : fieldNames(input.req.body);
  return { ...(fields.length > 0 ? { fields } : {}), ...refusal(input) };
}
