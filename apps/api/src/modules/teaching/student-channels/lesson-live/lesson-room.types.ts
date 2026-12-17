/** What a lesson's room cards read: start, end, the teacher's first arrival, the end stamp. */
export interface RoomTimes {
  id: string;
  starts_at: string;
  ends_at: string;
  started_at: string | null;
  room_ended_at: string | null;
}
