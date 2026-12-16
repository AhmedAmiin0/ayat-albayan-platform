import type { ChannelMediaGroup, ChannelMediaItem } from '@ab/shared';
import { LESSON_WINDOW } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import type { GroupContext, LessonRef } from './media-tabs.types';

const MINUTE_MS = 60_000;
const NO_LESSON = 'l:none';

/** A lesson's messages start when its window opens (docs/72 Part 7 item 3). */
const opensAt = (lesson: LessonRef): number =>
  Date.parse(lesson.starts_at) - LESSON_WINDOW.opensBeforeMin * MINUTE_MS;

/** The latest lesson whose window had opened at `at`; null before every lesson given. */
export function lessonFinder(lessons: readonly LessonRef[]) {
  const latestFirst = lessons.toSorted((a, b) => opensAt(b) - opensAt(a));
  return (at: string): LessonRef | null =>
    latestFirst.find((l) => opensAt(l) <= Date.parse(at)) ?? null;
}

type Head = Omit<ChannelMediaGroup, 'items'>;

const HEADS = {
  by_date: (item: ChannelMediaItem, ctx: GroupContext): Head => {
    const day = localDateIn(new Date(item.created_at), ctx.tz);
    return { key: `d:${day}`, day, lesson: null };
  },
  by_lesson: (item: ChannelMediaItem, ctx: GroupContext): Head => {
    const lesson = ctx.lessons.get(item.lesson_id ?? '') ?? null;
    return { key: lesson ? `l:${lesson.id}` : NO_LESSON, day: null, lesson };
  },
} satisfies Record<GroupContext['group'], (item: ChannelMediaItem, ctx: GroupContext) => Head>;

/**
 * The page's items by day (in the viewer's zone) or by lesson, each group where its first item
 * falls. The apps join a group that a page cut with the same key on the next page.
 */
export function groupItems(
  items: readonly ChannelMediaItem[],
  ctx: GroupContext,
): ChannelMediaGroup[] {
  const groups = new Map<string, ChannelMediaGroup>();
  for (const item of items) {
    const head = HEADS[ctx.group](item, ctx);
    const group = groups.get(head.key) ?? { ...head, items: [] };
    groups.set(head.key, { ...group, items: [...group.items, item] });
  }
  return [...groups.values()];
}
