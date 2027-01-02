import { counted } from '@ab/core';
import { remindersDue, type AcademyClock, type DueReminder } from '@ab/shared';
import { weekdayDayMonth } from '@ab/time';
import { pushDedupKey, type PushTarget } from '@/common/push/push.service';
import { ar } from '@/common/infra/i18n/server-text';
import { paperNotice } from '@/modules/people/staff/papers/notices';
import type { DueInput, EndingTogether } from './due-notices.types';

function together(due: readonly DueReminder[]): EndingTogether[] {
  const groups = new Map<string, EndingTogether>();
  for (const { last_day: lastDay, days } of due) {
    const key = `${lastDay}:${days}`;
    const count = (groups.get(key)?.count ?? 0) + 1;
    groups.set(key, { lastDay, days, count });
  }
  return [...groups.values()];
}

const dayText = (day: string): string =>
  weekdayDayMonth(new Date(`${day}T12:00:00Z`), { tz: 'UTC', locale: 'ar' });

/** The count is no part of the key: renewing one of them must not ring for the rest again. */
function officeNotice({ lastDay, days, count }: EndingTogether, holders: readonly string[]) {
  const { title, body } = ar.hr.papers.officeReminder;
  return paperNotice({
    subject: `staff_ends:${lastDay}:${days}`,
    wording: { title, body: counted(body, count).replace('{day}', dayText(lastDay)) },
    profileIds: [...holders],
  });
}

/**
 * What is due today: the holders get one notice for everything that ends on one day, with the
 * number, and each person one for a paper or contract of their own. A holder's own is in the
 * number already.
 */
export function dueNotices(
  { people, kinds, holders }: DueInput,
  clock: AcademyClock,
): PushTarget[] {
  const due = people.map(({ profile_id, ...held }) => ({
    profile_id,
    reminders: remindersDue({ kinds, ...held }, clock),
  }));
  const own = due.flatMap(({ profile_id, reminders }) =>
    profile_id === null || holders.includes(profile_id)
      ? []
      : reminders.map(({ key }) =>
          paperNotice({ subject: key, wording: ar.hr.papers.reminder, profileIds: [profile_id] }),
        ),
  );
  const office = holders.length === 0 ? [] : together(due.flatMap(({ reminders }) => reminders));
  return [...office.map((ending) => officeNotice(ending, holders)), ...own];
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
