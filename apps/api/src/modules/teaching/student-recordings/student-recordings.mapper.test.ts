import { describe, expect, it } from 'vitest';
import { joinRow, TEACHER_ID } from './student-recordings.fakes';
import { studentRecordingView } from './student-recordings.mapper';

const ctx = { url: 'https://files.test/rec.mp4', canManage: true };

describe('studentRecordingView', () => {
  it('takes the lesson start and teacher from the joined lesson', () => {
    const teachers = { id: TEACHER_ID, display_name_ar: 'أ. منى', display_name_en: null };
    const lessons = { starts_at: '2026-10-05T15:55:00.000Z', teacher_id: TEACHER_ID, teachers };
    const view = studentRecordingView({ ...joinRow(), lessons }, ctx);
    expect(view).toMatchObject({
      lesson_starts_at: '2026-10-05T15:55:00.000Z',
      teacher: { id: TEACHER_ID, display_name_ar: 'أ. منى' },
      url: ctx.url,
      duration_seconds: 3600,
    });
  });

  it('falls back to the recording start and no teacher when the lesson is gone', () => {
    const view = studentRecordingView({ ...joinRow({ lesson_id: null }), lessons: null }, ctx);
    expect(view).toMatchObject({
      lesson_id: '',
      lesson_starts_at: '2026-10-05T16:00:00.000Z',
      teacher: null,
    });
  });

  it('signs no url until the file is done, and reads an unknown status as failed', () => {
    expect(studentRecordingView(joinRow({ status: 'recording' }), ctx).url).toBeNull();
    expect(studentRecordingView(joinRow({ status: 'odd' }), ctx)).toMatchObject({
      status: 'failed',
      url: null,
    });
  });
});
