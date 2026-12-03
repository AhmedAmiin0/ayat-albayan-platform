import type { GoogleSyncKind, GoogleSyncState } from '@ab/catalog';

/** One google_sync_items row as the log reads it. */
export interface LogRow {
  id: string;
  kind: GoogleSyncKind;
  state: GoogleSyncState;
  skip_reason: string | null;
  google_id: string | null;
  attempts: number;
  last_error: string | null;
  planned: unknown;
  updated_at: string;
  lesson_id: string | null;
  student_id: string | null;
}

export interface LogLesson {
  starts_at: string;
  lesson_students: { student_id: string }[];
}

export interface LogNames {
  lesson?: LogLesson;
  people: Map<string, string>;
}
