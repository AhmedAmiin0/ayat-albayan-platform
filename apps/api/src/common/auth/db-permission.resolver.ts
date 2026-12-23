import { effectivePermissions } from '@ab/catalog';
import type { Db } from '@/common/db/db.module';
import type { UserAccess } from './access.types';
import type { PermissionCache } from './permission.cache';
import type { TestFlagReader } from './test-flag/test-flag.reader';
import { AccountDisabledError, type PermissionResolver } from './permissions';
import type { AuthUser } from './verify-token';

const ROLE_COLUMNS = 'id, key, is_system, role_permissions(permission)';
/** Its own key under the permission prefix: clear() still drops it, and no older entry is read. */
const accessKey = (userId: string): string => `access:${userId}`;
const NO_ACCESS: UserAccess = { role: null, permissions: [] };

interface RoleRow {
  key: string;
  is_system: boolean;
  role_permissions: { permission: string }[];
}

/**
 * The app's PermissionResolver: profiles.role (the base scope) + the held role (profiles.role_id,
 * or the system role of profiles.role when null) → its role_permissions → effectivePermissions.
 * Read from the DB, never from the token, so a changed role applies within the cache TTL; `access`
 * also returns profiles.role, which the guard puts on the user in place of the token's claim.
 * A user without a profile has no permissions (as with no role before). A disabled profile throws
 * AccountDisabledError (never cached), so a still-valid JWT is refused within the cache TTL.
 * `isTest`: profiles.is_test through TestFlagReader (its own short cache, false on any doubt).
 */
export function dbPermissionResolver(input: ResolverDeps): PermissionResolver {
  const { db, cache, flags } = input;
  const load = async (userId: string): Promise<UserAccess> => {
    const profile = await db.from('profiles').select('role, role_id, disabled_at').eq('id', userId).maybeSingle();
    if (profile.error) throw new Error(`permissions: ${profile.error.message}`);
    if (!profile.data) return NO_ACCESS;
    if (profile.data.disabled_at) throw new AccountDisabledError();
    const { role, role_id } = profile.data;
    const query = db.from('roles').select(ROLE_COLUMNS);
    const held = await (role_id ? query.eq('id', role_id) : query.eq('is_system', true).eq('base_role', role)).maybeSingle();
    if (held.error) throw new Error(`permissions: ${held.error.message}`);
    const row: RoleRow | null = held.data;
    if (!row) return { role, permissions: [] };
    const permissions = effectivePermissions({
      baseRole: role,
      granted: row.role_permissions.map((p) => p.permission),
      allGrantable: row.is_system && row.key === 'admin',
    });
    return { role, permissions };
  };
  const access = (user: AuthUser): Promise<UserAccess> => {
    if (!user.role) return Promise.resolve(NO_ACCESS);
    // Revocation and role changes must take effect on the next MCP request.
    if (user.mcp) return load(user.id);
    return cache.get(accessKey(user.id), () => load(user.id));
  };
  const resolve = async (user: AuthUser) => (await access(user)).permissions;
  return Object.assign(resolve, { access, isTest: (user: AuthUser) => flags.ofUser(user.id) });
}

interface ResolverDeps {
  db: Db;
  cache: PermissionCache;
  flags: TestFlagReader;
}
