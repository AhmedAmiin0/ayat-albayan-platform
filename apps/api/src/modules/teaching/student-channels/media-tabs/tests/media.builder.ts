import type {
  MediaMessageRow,
  MediaResourceRow,
} from '@/modules/teaching/student-channels/media-tabs/media-tabs.types';

const LESSON = 'b1000000-0000-4000-8000-000000000001';

/** `min` minutes after 10:00 on 2026-12-16 (UTC). */
export const at = (min: number): string => new Date(Date.UTC(2026, 11, 16, 10, min)).toISOString();

export const messageAt = (id: string, min: number, over: Partial<MediaMessageRow> = {}) => ({
  ...{ id, body: '', kind: 'photo', created_at: at(min) },
  ...{ attachment_path: `c1/${id}.jpg`, attachment_mime: 'image/jpeg', attachment_size: 10 },
  ...{ attachment_name: `${id}.jpg`, attachment_duration_ms: null },
  ...over,
});

export const resourceAt = (
  id: string,
  min: number,
  over: Partial<MediaResourceRow> = {},
): MediaResourceRow => ({
  ...{ id, lesson_id: LESSON, kind: 'file', title: `${id}.pdf`, url: null },
  ...{ storage_path: `${LESSON}/${id}.pdf`, mime: 'application/pdf', size_bytes: 20 },
  ...{ duration_ms: null, created_at: at(min), lesson: { starts_at: at(0) } },
  ...over,
});

export { LESSON };
