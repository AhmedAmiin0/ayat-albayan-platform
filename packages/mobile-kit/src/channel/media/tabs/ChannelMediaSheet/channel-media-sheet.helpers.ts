import type { ChannelMediaGroup } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { calendarDayText, dateClockText } from '@ab/time';
import type { Locale } from '@ab/core';
import type { MediaRowData } from './MediaRow';

interface HeadingWords {
  lessonOf: string;
  noLesson: string;
}

export interface HeadingContext {
  tz: string;
  locale: Locale;
  cycle: ClockCycle;
  words: HeadingWords;
}

const DAY = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const;
const LESSON = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** A group's heading: its day, its lesson's start in the viewer's zone, or «outside lessons». */
export function headingOf(g: ChannelMediaGroup, ctx: HeadingContext): string {
  if (g.day) return calendarDayText(g.day, ctx.locale, DAY);
  const start = g.lesson?.starts_at;
  const when = start ? dateClockText(new Date(start), ctx, LESSON) : null;
  return when ? ctx.words.lessonOf.replace('{date}', when) : ctx.words.noLesson;
}

/** The groups as one flat list for the virtualised list: each heading, then its items. */
export const mediaRows = (
  groups: readonly ChannelMediaGroup[],
  ctx: HeadingContext,
): MediaRowData[] =>
  groups.flatMap((g) => [
    { kind: 'head' as const, key: `h:${g.key}`, text: headingOf(g, ctx) },
    ...g.items.map((item) => ({ kind: 'item' as const, key: `i:${item.id}`, item })),
  ]);
