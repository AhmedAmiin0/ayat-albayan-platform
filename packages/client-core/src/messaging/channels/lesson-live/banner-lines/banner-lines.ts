import { counted } from '@ab/core';
import type { RunningLesson } from '@ab/shared';
import type { LiveReadAt } from '../lesson-live.types';
import { runningLessonClock } from '../running-lesson';
import type { RunningBannerContext, RunningBannerLines } from './banner-lines.types';

/**
 * The running banner's words: whose lesson, the minutes since its start in the Arabic count
 * forms, its end, the way in. Past ends_at the time-up line shows and the way in stays: a side
 * whose connection dropped may join again while the other keeps the room, which the server
 * decides on the join (docs/72 Part 7 item 3).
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
  const action = live.inside ? words.back : words.join;
  return { title, meta, label: `${title}، ${meta}`, action, lessonId: live.lessonId };
}
