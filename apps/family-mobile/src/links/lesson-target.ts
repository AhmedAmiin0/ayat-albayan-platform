import { z } from 'zod';
import { lessonHref } from '@/recordings';
import type { LessonTarget, LessonTargetInput } from './lesson-target.types';

const lessonId = z.uuid();
const LOADING: LessonTarget = { phase: 'loading' };
const INVALID: LessonTarget = { phase: 'invalid' };

const openFor = (input: LessonTargetInput, studentId: string | undefined): LessonTarget =>
  studentId === undefined
    ? INVALID
    : { phase: 'open', href: lessonHref({ studentId, lessonId: input.lessonId }) };

/** A child of a family of several: the one whose reads hold the lesson. */
const holderOf = (input: LessonTargetInput): string | undefined =>
  input.children.find((child) => child.lessonIds.includes(input.lessonId))?.studentId;

function knownTarget(input: LessonTargetInput, studentIds: readonly string[]): LessonTarget {
  const [only, ...others] = studentIds;
  if (others.length === 0) return openFor(input, only);
  return input.pending ? LOADING : openFor(input, holderOf(input));
}

/**
 * Where a lesson link (/join/<id>, /lesson/<id>) goes: the lesson screen needs the child, and the
 * link names none (docs/71 Part 3). The api answers a foreign lesson as unknown, so no child
 * holding it means the link is invalid here.
 */
export function lessonTarget(input: LessonTargetInput): LessonTarget {
  if (!lessonId.safeParse(input.lessonId).success) return INVALID;
  return input.studentIds === undefined ? LOADING : knownTarget(input, input.studentIds);
}
