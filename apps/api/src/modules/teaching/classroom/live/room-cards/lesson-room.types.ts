/** What a lesson's start and end cards read: its end, the teacher's first arrival, its end stamp. */
export interface RoomTimes {
  id: string;
  ends_at: string;
  started_at: string | null;
  room_ended_at: string | null;
}
