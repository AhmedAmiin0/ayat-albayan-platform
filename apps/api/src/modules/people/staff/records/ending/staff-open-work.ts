import type { Permission } from '@ab/catalog';
import { STAFF_OPEN_ITEMS, type StaffEnding, type StaffOpenItem } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { StaffOpenWorkRepo, type StaffPersonRow } from '@/modules/people/staff/records/store';

/** What only the holder of another key may hear about; null for the rest. */
const ITEM_KEYS: Readonly<Record<StaffOpenItem, Permission | null>> = {
  ...{ students: null, lessons: null, login: null },
  ...{ papers: 'staff.papers', leave: 'staff.leave', pay: 'staffpay.read' },
};

const maySee = (user: AuthUser, item: StaffOpenItem): boolean => {
  const key = ITEM_KEYS[item];
  return key === null || can(user, key);
};

/** What somebody who leaves still has open, each settled in its own place. */
@Injectable()
export class StaffOpenWork {
  constructor(private readonly work: StaffOpenWorkRepo) {}

  async of(person: StaffPersonRow, user: AuthUser): Promise<StaffEnding> {
    const now = new Date();
    const asked = STAFF_OPEN_ITEMS.filter((item) => maySee(user, item)).map(async (item) => ({
      item,
      count: await this.work.count(item, person, now),
    }));
    const open = (await Promise.all(asked)).filter(({ count }) => count > 0);
    return { teacher_id: person.teacher_id, profile_id: person.profile_id, open };
  }
}
