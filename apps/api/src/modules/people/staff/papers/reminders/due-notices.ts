import { remindersDue, type AcademyClock, type PaperKindRule } from '@ab/shared';
import { pushDedupKey, type PushTarget } from '@/common/push/push.service';
import { ar } from '@/common/infra/i18n/server-text';
import { paperNotice } from '@/modules/people/staff/papers/notices';
import type { StaffEndingRow } from '@/modules/people/staff/papers/store';

interface DueInput {
  people: readonly StaffEndingRow[];
  kinds: readonly PaperKindRule[];
  /** The logins that hold `staff.papers`. */
  holders: readonly string[];
}

/** One notice for each paper or contract that is due today: to the holders and to the person. */
export function dueNotices(
  { people, kinds, holders }: DueInput,
  clock: AcademyClock,
): PushTarget[] {
  return people.flatMap(({ profile_id, ...held }) => {
    const profileIds = [...new Set([...holders, ...(profile_id === null ? [] : [profile_id])])];
    return remindersDue({ kinds, ...held }, clock).map(({ key }) =>
      paperNotice({ subject: key, wording: ar.hr.papers.reminder, profileIds }),
    );
  });
}

export const keysOf = (notice: PushTarget): string[] =>
  notice.profileIds.map((id) => pushDedupKey(notice, id));

/** A key stays due until the next reminder day, so most logins were told by an earlier run. */
export function untold(notices: readonly PushTarget[], told: ReadonlySet<string>): PushTarget[] {
  return notices
    .map((notice) => ({
      ...notice,
      profileIds: notice.profileIds.filter((id) => !told.has(pushDedupKey(notice, id))),
    }))
    .filter(({ profileIds }) => profileIds.length > 0);
}
