import type { ChannelMediaItem, ChannelMediaTab } from '@ab/shared';
import { ICON_PATHS } from '../../../../../chat-ui/icons/card-paths';
import { t } from '../../../../../lib/i18n/i18n';
import { shape, space } from '../../../../../theme';
import type { MediaRowData, MediaRowProps } from './MediaRow.types';

const TAB_PATHS: Readonly<Record<ChannelMediaTab, string>> = {
  photos: ICON_PATHS.photo,
  files: ICON_PATHS.file,
  links: ICON_PATHS.link,
  voices: ICON_PATHS.voice,
};

const itemOf = (row: MediaRowData): ChannelMediaItem | null =>
  row.kind === 'item' ? row.item : null;
const headingOf = (row: MediaRowData): string => (row.kind === 'head' ? row.text : '');
const fromLessonOf = (item: ChannelMediaItem | null): string | null =>
  item?.source === 'resource' ? t.studentChannel.mediaTabs.resource : null;

/** A row's parts: its heading or item, the item's glyph, «from the lesson» and its spoken name. */
function rowParts(row: MediaRowData) {
  const item = itemOf(row);
  const fromLesson = fromLessonOf(item);
  return {
    heading: headingOf(row),
    item,
    path: item ? TAB_PATHS[item.tab] : null,
    fromLesson,
    label: [item?.title, fromLesson].filter(Boolean).join('، '),
  };
}

/** A photo's thumbnail: the row's 44pt target plus air, square. */
const THUMB = space[7];

export const ROW_STYLE = {
  head: { paddingTop: space[4], paddingBottom: space[1] },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: shape.control.touch,
    paddingVertical: space[1],
  },
  thumb: { width: THUMB, height: THUMB, borderRadius: shape.radius.md },
  words: { flex: 1, minWidth: 0 },
} as const;

/** The row's parts, and its press: only an item with a link opens. */
export function mediaRowView({ row, onOpen }: MediaRowProps) {
  const parts = rowParts(row);
  const { item } = parts;
  const url = item?.url;
  return { ...parts, open: item && url ? () => onOpen({ ...item, url }) : undefined };
}
