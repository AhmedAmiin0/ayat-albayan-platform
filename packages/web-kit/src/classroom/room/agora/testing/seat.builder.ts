import type { AgoraSeat } from '@ab/web-kit/classroom/room/agora/seat';

/** The teacher's seat: uid 1, whose screen the people route lists as 1001. */
export const aSeat = (change: Partial<AgoraSeat> = {}): AgoraSeat => ({
  room: 'room-1',
  role: 'teacher',
  agora: { app_id: 'app-1', uid: 1, identity: `${change.role ?? 'teacher'}-1`, pass: 'pass-1' },
  ...change,
});
