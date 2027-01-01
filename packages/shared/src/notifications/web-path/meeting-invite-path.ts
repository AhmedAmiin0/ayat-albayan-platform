import type { StaffRole } from '@ab/catalog';
import { z } from 'zod';
import { opensStaffPapers } from '../../people/staff';
import { staffPapersWebPath } from '../staff-papers';
import type { Data } from './web-path.types';

const meetingData = z.object({ meetingId: z.guid() });

const MEETINGS: Readonly<Record<StaffRole, string>> = {
  admin: '/admin/classrooms',
  teacher: '/teacher',
  sales: '/sales/meetings',
  assistant: '/assistant',
};

/** The meeting, else the reader's meetings. Notices about staff papers travel as this kind too. */
export function meetingInvitePath(area: StaffRole, data: Data): string {
  if (opensStaffPapers(data)) return staffPapersWebPath(area, data);
  const { meetingId } = meetingData.safeParse(data).data ?? {};
  return meetingId ? `/meeting/${meetingId}` : MEETINGS[area];
}
