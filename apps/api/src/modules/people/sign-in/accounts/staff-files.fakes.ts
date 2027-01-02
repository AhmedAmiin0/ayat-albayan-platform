import type { StaffLoginRule } from '@/modules/people/staff';

/** The staff file's rule over the logins that are on file (none unless a test names them). */
export const fakeStaffFiles = (onFile: readonly string[] = []): StaffLoginRule =>
  ({
    keepsFromFamily: async ({ id }: { id: string }) => onFile.includes(id),
  }) as unknown as StaffLoginRule;
