import { counted } from '@ab/core';
import type { RunningLesson } from '@ab/shared';
import type { LiveReadAt, RunningLessonClock } from '../lesson-live.types';
import { runningLessonClock } from '../running-lesson';
import type {
  RunningBannerContext,
  RunningBannerLines,
  RunningBannerWords,
} from './banner-lines.types';

const actionOf = (live: RunningLessonClock, words: RunningBannerWords): string | null => {
  if (live.over) return null;
  return live.inside ? words.back : words.join;
};

/**
 * The running banner's words: whose lesson, the minutes since its start in the Arabic count
 * forms, its end, the way in. Past ends_at the server takes no join, so the time-up line shows
 * and no button.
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
  const action = actionOf(live, words);
  return { title, meta, label: `${title}، ${meta}`, action, lessonId: live.lessonId };
}
