// Test fixtures and HTTP harness for the word marks routes (test-only, excluded from the build by
// *.fakes.ts).
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { TeachersRepo } from '@/modules/people/teachers';
import { WordMarksModule } from './word-marks.module';
import { WordMarksRepo } from './word-marks.repo';
import type { WordMarksLesson } from './word-marks.types';

export const LESSON_ID = 'e1000000-0000-4000-8000-000000000001';
export const STUDENT = '51000000-0000-4000-8000-000000000001';
export const OTHER_STUDENT = '51000000-0000-4000-8000-000000000009';
export const TEACHER_ID = '7e000000-0000-4000-8000-000000000001';
export const KEY = 'ab000000-0000-4000-8000-000000000001';
export const LESSON: WordMarksLesson = { teacher_id: TEACHER_ID, student_ids: [STUDENT] };

const USERS: Record<string, AuthUser> = {
  teacher: { id: 'te-1', email: null, role: 'teacher' },
  otherTeacher: { id: 'te-2', email: null, role: 'teacher' },
  admin: { id: 'ad-1', email: null, role: 'admin' },
  guardian: { id: 'gu-1', email: null, role: 'guardian' },
};
export type Who = keyof typeof USERS;

export const saveBody = (over: object = {}) => ({
  idempotency_key: KEY,
  student_id: STUDENT,
  marks: [{ word: '2:255:1', kind: 'mistake' }],
  ...over,
});

export function fakes() {
  const repo = {
    lessonOf: vi.fn(async (): Promise<WordMarksLesson | null> => LESSON),
    save: vi.fn(async () => ({ saved: 1, replayed: false })),
    list: vi.fn(async () => ({ marks: [{ student_id: STUDENT, word: '1:1:1', kind: 'note' as const }] })),
  };
  const rows: Record<string, string> = { 'te-1': TEACHER_ID, 'te-2': 'another-teacher' };
  const teachers = { idByProfile: vi.fn(async (id: string) => rows[id] ?? null) };
  return { repo, teachers };
}

export async function wordMarksApp() {
  const f = fakes();
  const builder = Test.createTestingModule({ imports: [featureRoot(WordMarksModule)] })
    .overrideProvider(WordMarksRepo).useValue(f.repo)
    .overrideProvider(TeachersRepo).useValue(f.teachers);
  const app = await bootWith(builder, USERS);
  const call = (input: { method: 'GET' | 'POST'; who: Who; body?: object }) =>
    app.inject({
      method: input.method,
      url: `/lessons/${LESSON_ID}/word-marks`,
      headers: { authorization: `Bearer ${input.who}` },
      ...(input.body && { payload: input.body }),
    });
  return { app, call, ...f };
}
