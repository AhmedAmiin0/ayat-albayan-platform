import { NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import type { LessonResourcesRepo } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.repo';
import type {
  LessonResourceRow,
  ResourceLesson,
  StoredObject,
} from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.types';

// Test data (not a test): one lesson of teacher T1, its students, and resources on it.

export const LESSON = '11111111-1111-4111-8111-111111111111';
export const RESOURCE = '22222222-2222-4222-8222-222222222222';
export const STUDENT = '33333333-3333-4333-8333-333333333333';
export const OTHER_STUDENT = '44444444-4444-4444-8444-444444444444';
const TEACHER_ID = 'T1';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const TEACHER = user('teacher-1', 'teacher');
export const OTHER_TEACHER = user('teacher-2', 'teacher');
export const GUARDIAN = user('guardian-1', 'guardian');
export const OTHER_GUARDIAN = user('guardian-2', 'guardian');

const lessonRef = (): ResourceLesson => ({ id: LESSON, teacher_id: TEACHER_ID });

/** aResource().file().build(): a link by default. */
export function aResource(over: Partial<LessonResourceRow> = {}) {
  const row: LessonResourceRow = {
    id: RESOURCE,
    lesson_id: LESSON,
    teacher_id: TEACHER_ID,
    kind: 'link',
    title: 'سورة الملك',
    url: 'https://quran.com/67',
    storage_path: null,
    mime: null,
    size_bytes: null,
    duration_ms: null,
    created_at: '2026-12-18T08:00:00+00:00',
    deleted_at: null,
    ...over,
  };
  return {
    file: () => aResource({ ...row, kind: 'file', url: null, ...stored('a.pdf') }),
    voice: () =>
      aResource({ ...row, kind: 'voice', url: null, duration_ms: 4000, ...stored('v.m4a') }),
    deleted: () => aResource({ ...row, deleted_at: '2026-12-18T09:00:00+00:00' }),
    build: (): LessonResourceRow => row,
  };
}

const stored = (name: string) => ({
  storage_path: `${LESSON}/${name}`,
  mime: name.endsWith('.pdf') ? 'application/pdf' : 'audio/mp4',
  size_bytes: 900,
});

/** teacher-1 teaches T1; any other login teaches T9. */
export const teachersFake = () => ({
  idByProfile: (id: string) => Promise.resolve(id === TEACHER.id ? TEACHER_ID : 'T9'),
});

/** guardian-1's family holds STUDENT; guardian-2's holds OTHER_STUDENT. */
export const scopesFake = () => ({
  student: vi.fn((u: AuthUser, studentId: string) => {
    const mine = u.id === GUARDIAN.id ? STUDENT : OTHER_STUDENT;
    if (studentId !== mine) return Promise.reject(new NotFoundException());
    return Promise.resolve({ id: studentId });
  }),
});

const insertedAs = (row: Parameters<LessonResourcesRepo['insert']>[0]) => ({
  kind: row.kind,
  title: row.title,
  url: row.url ?? null,
  storage_path: row.storage_path ?? null,
  mime: row.mime ?? null,
  size_bytes: row.size_bytes ?? null,
  duration_ms: row.duration_ms ?? null,
});

export const repoFake = () => ({
  lesson: vi.fn((id: string) => Promise.resolve(id === LESSON ? lessonRef() : null)),
  attends: vi.fn((i: { studentId: string }) => Promise.resolve(i.studentId === STUDENT)),
  salesOwns: vi.fn((_: { profileId: string; lessonId: string }) => Promise.resolve(true)),
  ofLesson: vi.fn(() => Promise.resolve([aResource().build(), aResource().file().build()])),
  byId: vi.fn(() => Promise.resolve<LessonResourceRow | null>(aResource().file().build())),
  insert: vi.fn((row: Parameters<LessonResourcesRepo['insert']>[0]) =>
    Promise.resolve(aResource(insertedAs(row)).build()),
  ),
  remove: vi.fn(() => Promise.resolve()),
  claimCard: vi.fn(() => Promise.resolve(true)),
  releaseCard: vi.fn(() => Promise.resolve()),
});

export const storageFake = () => ({
  signedUpload: vi.fn((s: { bucket: string; path: string }) =>
    Promise.resolve({ bucket: s.bucket, path: s.path, token: 't', signed_url: 'https://s/u' }),
  ),
  info: vi.fn(() => Promise.resolve<StoredObject>({ size: 900, contentType: 'application/pdf' })),
  remove: vi.fn(() => Promise.resolve()),
  signedDownloads: vi.fn((i: { paths: readonly string[] }) =>
    Promise.resolve(new Map(i.paths.map((p) => [p, `https://s/${p}?token=x`]))),
  ),
});
