import type { GoogleClient, GoogleEventBody } from '@/modules/platform/google-sync/google-client.port';
import type { LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';

/** A new event about to be inserted on a calendar. */
export interface Inserting {
  google: GoogleClient;
  calendarId: string;
  src: LessonSource;
  event: GoogleEventBody;
  hash: string;
}
