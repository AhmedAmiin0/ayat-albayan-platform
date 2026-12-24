import { z } from 'zod';
import { systemResolver } from '@/common/auth/auth.guard';
import type { RouteContract } from '@/route-map/route-map.types';
import type { AuthUser } from '@/common/auth/verify-token';
import { permissionKeys, type RouteAccess } from '@/common/auth/parity/route-walk.test-util';
import type { OwnedRouteTests } from './ownership.schemas';
import type { RouteMapDiff } from './owned-routes.types';

/** The logins that must see only their own rows (audit OPS-9); admin and assistant see all. */
const SCOPED_ROLES: readonly NonNullable<AuthUser['role']>[] = ['teacher', 'guardian', 'student', 'sales'];

/** Every permission one of the scoped roles holds by default. */
export async function scopedPermissions(): Promise<ReadonlySet<unknown>> {
  const sets = await Promise.all(
    SCOPED_ROLES.map((role) => systemResolver({ id: role, email: null, role })),
  );
  return new Set<unknown>(sets.flat());
}

const hasParam = (r: RouteAccess) => r.route.includes('/:');

const reachedWith = (held: ReadonlySet<unknown>) => (r: RouteAccess) =>
  !r.isPublic && (r.signedIn || permissionKeys(r).some((key) => held.has(key)));

/** 'METHOD /path' of every id route a scoped login can call, sorted, once each. */
export function ownedRoutes(
  routes: readonly RouteAccess[],
  held: ReadonlySet<unknown>,
): string[] {
  const owned = routes.filter((r) => hasParam(r) && reachedWith(held)(r)).map((r) => r.route);
  return [...new Set(owned)].sort();
}

/**
 * A query or body field that names a student's or a family's row. A teacher, a catalog entry
 * (tag, list) or a staff profile is shared by every login of the role, and clientRequestId is the
 * caller's own retry key, so those are not ownership ids.
 */
const OWNED_FIELD =
  /^(student|subscription|lesson|excludeLesson|message|payment|guardian|lead)(Id|Ids|_id|_ids)$/;
const fieldsSchema = z
  .object({ properties: z.record(z.string(), z.unknown()) })
  .catch({ properties: {} });
const ownedFieldsOf = (part: unknown): string[] =>
  Object.keys(fieldsSchema.parse(part).properties).filter((f) => OWNED_FIELD.test(f));

/** 'METHOD /path?field' of every owned id a scoped login can send in a query or a body, sorted. */
export function ownedInputs(input: {
  routes: readonly RouteAccess[];
  held: ReadonlySet<unknown>;
  contracts: Readonly<Record<string, RouteContract>>;
}): string[] {
  const reached = input.routes.filter(reachedWith(input.held)).map((r) => r.route);
  const owned = reached.flatMap((route) => {
    const contract = input.contracts[route] ?? {};
    const fields = [...ownedFieldsOf(contract.query), ...ownedFieldsOf(contract.body)];
    return fields.map((field) => `${route}?${field}`);
  });
  return [...new Set(owned)].sort();
}

export function compareRouteMap(now: readonly string[], map: OwnedRouteTests): RouteMapDiff {
  const listed = Object.keys(map);
  return {
    unmapped: now.filter((r) => !listed.includes(r)),
    stale: listed.filter((r) => !now.includes(r)),
  };
}
