import type { LinkKind } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ADMIN_ACTOR } from '@/modules/people/users/users.fakes';
import { codeOf, loginOf, OFFICE, setupStaffFiles } from './users.staff-file.fakes';

// A record brings its own number, and a code sent there opens the login that is linked to it. So a
// login on file asks the rule of the staff file for a record of any kind (docs/83-hr.md §4).

const RECORDS: [LinkKind, string][] = [
  ['teacher', 'tt1'],
  ['guardian', 'gg1'],
  ['student', 'ss1'],
];

describe.each(RECORDS)('linking a login to the record of a %s', (role, linked_id) => {
  const change = { role, linked_id };
  const setup = () => {
    const kit = setupStaffFiles();
    kit.staffFiles.assertMayLink.mockResolvedValue();
    return kit;
  };

  it('is refused for a login on file without staff.papers, and nothing is written', async () => {
    const kit = setup();
    expect(await codeOf(kit.updater.update('sales1', change, OFFICE))).toBe('permission_not_held');
    expect(kit.staffFiles.assertMayChangeSignIn).toHaveBeenCalledWith(OFFICE.permissions, 'sales1');
    expect(kit.store.rows.find(({ id }) => id === 'sales1')?.role).toBe('sales');
    expect([loginOf(kit, linked_id), kit.auth.calls, kit.store.synced]).toEqual([null, [], []]);
    expect(kit.audit.record).not.toHaveBeenCalled();
  });

  it('goes through for a login on file with staff.papers', async () => {
    const kit = setup();
    expect(await codeOf(kit.updater.update('sales1', change, ADMIN_ACTOR))).toBe('ok');
    expect(loginOf(kit, linked_id)).toBe('sales1');
  });

  it('goes through as before for a login that is not on file', async () => {
    const kit = setup();
    kit.staffFiles.assertMayChangeSignIn.mockResolvedValue();
    expect(await codeOf(kit.updater.update('sales1', change, OFFICE))).toBe('ok');
    expect(loginOf(kit, linked_id)).toBe('sales1');
  });
});
