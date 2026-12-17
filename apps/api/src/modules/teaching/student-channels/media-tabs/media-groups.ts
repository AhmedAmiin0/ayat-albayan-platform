import type { ChannelMediaGroup, ChannelMediaItem } from '@ab/shared';
import { joinWindow, LESSON_WINDOW, type JoinWindowConfig } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import type { GroupContext, LessonRef, LessonSpan } from './media-tabs.types';

const NO_LESSON = 'l:none';

/**
 * A lesson's messages: from its window's opening (docs/72 Part 7 item 3) to 30 minutes after its
 * end, the time a family takes to send the homework photo; later ones are outside the lessons.
 */
const MESSAGES_WINDOW: JoinWindowConfig = { ...LESSON_WINDOW, closesAfterMin: 30 };

const holds = (at: Date) => (lesson: LessonSpan) =>
  joinWindow(lesson, at, MESSAGES_WINDOW).state === 'open';

/** The latest-starting lesson whose messages window holds `at`; null outside every one. */
export function lessonFinder(lessons: readonly LessonSpan[]) {
  const latestFirst = lessons.toSorted((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  return (at: string): LessonRef | null => {
    const found = latestFirst.find(holds(new Date(at)));
    return found ? { id: found.id, starts_at: found.starts_at } : null;
  };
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
