import { HOME_BY_ROLE, type StaffRole } from '@ab/catalog';
import { z } from 'zod';
import { opensStaffPapers } from '../../people/staff';
import { leaveOfNotice } from '../../schedule/stand-in';
import { staffPapersWebPath } from '../staff-papers';
import type { Data } from './web-path.types';

const meetingData = z.object({ meetingId: z.guid() });

const MEETINGS: Readonly<Record<StaffRole, string>> = {
  admin: '/admin/classrooms',
  teacher: '/teacher',
  sales: '/sales/meetings',
  assistant: '/assistant',
};

/** Only the admin area has the page of a leave; the others land at home. */
const leavePath = (area: StaffRole, timeOffId: string): string =>
  area === 'admin' ? `/admin/leave-lessons/${timeOffId}` : HOME_BY_ROLE[area];

/** The meeting, else the reader's meetings. Notices of the staff module travel as this kind too. */
export function meetingInvitePath(area: StaffRole, data: Data): string {
  if (opensStaffPapers(data)) return staffPapersWebPath(area, data);
  const leave = leaveOfNotice(data);
  if (leave !== null) return leavePath(area, leave);
  const { meetingId } = meetingData.safeParse(data).data ?? {};
  return meetingId ? `/meeting/${meetingId}` : MEETINGS[area];
}
