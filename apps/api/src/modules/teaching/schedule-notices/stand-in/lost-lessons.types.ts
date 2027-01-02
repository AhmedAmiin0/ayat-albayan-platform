/** An open lesson that a change of its course or series takes away. */
export interface LostLesson {
  id: string;
  starts_at: string;
  teacher_id: string;
  stand_in_for: string | null;
}
