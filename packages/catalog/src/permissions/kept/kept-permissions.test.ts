import { describe, expect, it } from 'vitest';
import { PERMISSION_AREAS, PERMISSION_ROWS } from '../catalog.data';
import { defaultGrantsOf, selfPermissionsOf, systemPermissionsOf } from '../catalog';
import { USER_ROLES } from '../roles';

// The order is part of the list: the role matrix shows the rows as they stand. The file changes
// only with a PR that adds, removes or regrants a permission.
describe('the permission catalogue (R-GND-01)', () => {
  it('keeps its areas, its rows in order and what each base role holds', async () => {
    const roles = USER_ROLES.map((role) => ({
      role,
      grants: defaultGrantsOf(role),
      self: selfPermissionsOf(role),
      holds: systemPermissionsOf(role),
    }));
    const kept = { areas: PERMISSION_AREAS, rows: PERMISSION_ROWS, roles };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/permissions.json',
    );
  });
});
