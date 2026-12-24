import type { ChannelPickedFile } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { LessonResources } from '@/teacher/student-file/LessonResources';

export const LESSON = 'a1111111-1111-4111-8111-111111111111';
export const RES = 'd1111111-1111-4111-8111-111111111111';
export const LIST = `/teachers/me/lessons/${LESSON}/resources`;

export const item = {
  ...{ id: RES, lesson_id: LESSON, kind: 'file', title: 'واجب الحفظ' },
  ...{ url: 'https://signed.test/a.pdf', mime: 'application/pdf', size_bytes: 10 },
  ...{ duration_ms: null, created_at: '2026-12-17T10:00:00.000Z' },
};

const slot = {
  ...{ bucket: 'lesson-resources', path: `${LESSON}/a.pdf` },
  ...{ token: 't', signedUrl: 'https://s.t' },
};

/** The API's answers to an upload: the signed slot, then the new material. */
export const stored = async ({ path }: { path: string }) =>
  path.endsWith('/upload-url') ? slot : item;

const bytes = new ArrayBuffer(8);
export const pdf: ChannelPickedFile = {
  ...{ name: 'واجب.pdf', mime: 'application/pdf', size: 1024, bytes },
};
export const note: ChannelPickedFile = {
  ...{ name: 'voice.m4a', mime: 'audio/mp4', size: 8, bytes, durationMs: 7200 },
};

export const openMaterials = () =>
  renderWithQuery(<LessonResources lessonId={LESSON} />, freshQueryClient());
