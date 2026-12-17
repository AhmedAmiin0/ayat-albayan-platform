// Teacher meetings (docs/72 Part 7 item 8): meetings.write stays the scheduled meeting; these
// add the instant link and who may be invited. A teacher reaches only their own students.
export const MEETING_ROWS = [
  { key: 'meetings.instant', area: 'classroom', grants: ['teacher', 'sales'] },
  { key: 'meetings.invite_staff', area: 'classroom', grants: ['teacher', 'sales'] },
  { key: 'meetings.invite_students', area: 'classroom', grants: ['teacher', 'sales'] },
] as const;
