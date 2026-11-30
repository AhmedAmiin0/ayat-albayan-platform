import {
  meLoaded,
  meQueryOptions,
  permissionsOf,
  permissionsView,
  type Can,
} from '@ab/client-core';
import {
  canHideMessages,
  canUnhideMessages,
  type CorrectionActor,
  sendsAllTemplates,
} from '@ab/shared';
import type { Permission } from '@ab/catalog';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { call } from '../lib/http/api';
import { useMeZone } from './use-me-zone';

export { permissionsOf, type Can };

/** GET /auth/me: role, permissions, tz and locale; one query for every hook that reads it. */
export const meQuery = () => meQueryOptions(call);

/**
 * Dynamic roles: the app stays role-gated (admin, teacher, sales and assistant trees,
 * verify-role.ts), and the admin screens that map to a permission hide what the held role does not
 * grant. One behaviour with web (@ab/client-core, docs/27 E2, owner D6): until /auth/me has
 * answered nothing is granted. The tab bars never see that state: the startup screen stays up until
 * /auth/me is loaded (useMeReady).
 */
export function usePermissions(): Can {
  return permissionsView(useQuery(meQuery()).data).can;
}

/** Fetches /auth/me while missing; sets the viewer's zone from its `tz` (docs/34) before mount. */
export function useMeReady(signedIn: boolean): boolean {
  const me = useQuery({ ...meQuery(), enabled: signedIn });
  const zoned = useMeZone(me.data, signedIn);
  return !signedIn || (meLoaded(me.data) && zoned);
}

/** The signed-in profile's id from /auth/me; '' until it answers, and signed out (no fetch). */
export function useMeId(signedIn: boolean): string {
  const me = useQuery({ ...meQuery(), enabled: signedIn });
  const id: unknown = signedIn && meLoaded(me.data) ? Reflect.get(me.data, 'id') : null;
  return typeof id === 'string' ? id : '';
}

/**
 * Does /auth/me list this key? false until it answers, as usePermissions. For a key that switches a
 * screen to another role's view (self.sales: a salesperson's chat).
 */
export function useHolds(permission: Permission): boolean {
  const me = useQuery(meQuery());
  return permissionsOf(me.data).includes(permission);
}

/**
 * Strict: is /auth/me a base-role admin? false until it answers (the Google card's API is admins
 * only).
 */
export function useIsAdmin(): boolean {
  const me = useQuery(meQuery());
  return (
    typeof me.data === 'object' && me.data !== null && Reflect.get(me.data, 'role') === 'admin'
  );
}

/** /auth/me's base role, null until it answers. */
function roleOf(data: unknown): string | null {
  const role: unknown =
    typeof data === 'object' && data !== null ? Reflect.get(data, 'role') : null;
  return typeof role === 'string' ? role : null;
}

/**
 * Every template from the picker (shared sendsAllTemplates: never an assistant); false until
 * /auth/me answers.
 */
export function useSendsAllTemplates(): boolean {
  const me = useQuery(meQuery());
  return sendsAllTemplates({ role: roleOf(me.data), permissions: permissionsOf(me.data) });
}

/** Hide (admin, sales) and unhide (admin) on WhatsApp bubbles; false until /auth/me answers. */
export function useHideRights(): { hide: boolean; unhide: boolean } {
  const me = useQuery(meQuery());
  const who = { role: roleOf(me.data), permissions: permissionsOf(me.data) };
  return { hide: canHideMessages(who), unhide: canUnhideMessages(who) };
}

/** Null until /auth/me answers. */
export function useMeActor(): CorrectionActor | null {
  const me = useQuery(meQuery());
  const id: unknown = meLoaded(me.data) ? Reflect.get(me.data, 'id') : null;
  return typeof id === 'string' ? { id, role: roleOf(me.data) } : null;
}

const testFlagSchema = z.object({ is_test: z.literal(true) });

/**
 * /auth/me `is_test` (docs/56); false until it answers, on an older API and while not enabled
 * (signed out: no fetch, and a cached answer is not trusted).
 */
export function useIsTestAccount(enabled = true): boolean {
  const me = useQuery({ ...meQuery(), enabled });
  return enabled && testFlagSchema.safeParse(me.data).success;
}
