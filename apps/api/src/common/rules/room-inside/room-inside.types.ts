/** A classroom_participants row of the lesson, with the guest link's student. */
export interface ParticipantRow {
  role: string;
  user_id: string | null;
  entered_at: string | null;
  /** Null while still inside (LiveKit's participant_left, or the room's end, sets it). */
  left_at: string | null;
  /** The guest link: made for the student, or sent for them by staff (sent_for_student_id). */
  link: { student_id: string | null; sent_for_student_id: string | null } | null;
}
