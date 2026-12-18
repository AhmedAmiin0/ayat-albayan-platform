import { counted } from '@ab/core';
import type { RunningLesson } from '@ab/shared';
import type { LiveReadAt } from '../lesson-live.types';
import { runningLessonClock } from '../running-lesson';
import type {
  RunningBannerContext,
  RunningBannerLines,
  RunningBannerWords,
} from './banner-lines.types';

const actionOf = (lesson: RunningLesson, words: RunningBannerWords): string | null => {
  if (lesson.can_join === false) return null;
  return lesson.inside ? words.back : words.join;
};

/**
 * The running banner's words: whose lesson, the minutes since its start in the Arabic count
 * forms, its end, the way in. Past ends_at the time-up line shows and the way in stays, since a
 * side whose connection dropped may join again while the other keeps the room (docs/72 Part 7
 * item 3); a read that says this viewer may not (can_join false) leaves no way in.
 */
export function runningBannerLines(
  lesson: RunningLesson,
  at: LiveReadAt,
  { words, endsText, name }: RunningBannerContext,
): RunningBannerLines {
  const live = runningLessonClock(lesson, at);
  const title = name ? words.runningWith.replace('{name}', name) : words.running;
  const tail = live.over ? words.timeUp : words.endsAt.replace('{time}', endsText);
  const meta = `${counted(words.elapsed, live.elapsedMin)} · ${tail}`;
  const action = actionOf(lesson, words);
  return { title, meta, label: `${title}، ${meta}`, action, lessonId: live.lessonId };
}
