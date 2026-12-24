import { counted } from '@ab/core';
import type { GroupBlock, LessonBlock, TimedItem } from '@ab/schedule';
import { t } from '../../../../../lib/i18n/i18n';
import type { BlockFace, WeekBlockProps } from './WeekBlock.types';

const groupCount = (n: number) => counted(t.schedule.lessonCount, n);

const GROUP_LOOK = { tone: 'neutral', glyph: 'fill' } as const;

type Rest<L extends TimedItem> = Omit<WeekBlockProps<L>, 'block' | 'at'>;

function lessonFace<L extends TimedItem>(block: LessonBlock<L>, p: Rest<L>): BlockFace {
  const { item, before, after } = block.span;
  const edges = [before ? t.scheduleViews.fromPrevDay : '', after ? t.scheduleViews.toNextDay : ''];
  return {
    lines: [
      { key: 'time', text: p.text.time(item) },
      { key: 'title', text: p.text.title(item) },
    ],
    spoken: [p.text.spoken(item), ...edges].filter(Boolean).join(t.common.listSeparator),
    look: p.text.look(item),
    glyph: p.text.look(item).glyph,
    press: () => p.onItem(item),
  };
}

function groupFace<L extends TimedItem>(block: GroupBlock<L>, p: Rest<L>): BlockFace {
  const group = { items: block.items, date: p.date, start: block.start, end: block.end };
  return {
    lines: [{ key: 'count', text: groupCount(block.items.length) }],
    spoken: p.group(group),
    look: GROUP_LOOK,
    glyph: null,
    press: () => p.onGroup(group),
  };
}

/** A lone lesson's time and name, or a group's count; each with its spoken name and tap. */
export const blockFace = <L extends TimedItem>({ block, ...rest }: WeekBlockProps<L>): BlockFace =>
  block.kind === 'lesson' ? lessonFace(block, rest) : groupFace(block, rest);

/** The lines a block of `height` holds, at least one. */
export const linesThatFit = (height: number, line: number): number =>
  Math.max(Math.floor(height / line), 1);
