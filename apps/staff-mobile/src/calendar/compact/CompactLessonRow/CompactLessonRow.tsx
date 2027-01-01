import { AppText, ListRow, type, useTheme } from '@ab/mobile-kit';
import type { CompactLesson, CompactLessonRowProps } from './CompactLessonRow.types';
import { StatusWords } from './StatusWords';
import { useCompactLessonRow } from './use-compact-lesson-row';

/** One lesson on one short row, a 44pt button to its details (docs/29 §4); no buttons on it. */
export function CompactLessonRow<L extends CompactLesson>(props: CompactLessonRowProps<L>) {
  const { color } = useTheme();
  const r = useCompactLessonRow(props);
  return (
    <ListRow
      leading={
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{
            width: r.timeWidth,
            fontFamily: type.ui[600],
            fontSize: type.size.body,
            lineHeight: type.lineHeight(type.size.body),
            color: color.ink2,
            fontVariant: ['tabular-nums'],
          }}
        >
          {r.time}
        </AppText>
      }
      title={r.who}
      subtitle={r.subtitle}
      trailing={r.words.length > 0 ? <StatusWords words={r.words} /> : undefined}
      onPress={r.press}
      accessibilityLabel={r.press ? r.label : undefined}
      accessibilityHint={r.press ? r.hint : undefined}
    />
  );
}
