/** What a lesson's room cards read: its end, the teacher's first arrival, the end stamp. */
export interface RoomTimes {
  id: string;
  ends_at: string;
  started_at: string | null;
  room_ended_at: string | null;
}
