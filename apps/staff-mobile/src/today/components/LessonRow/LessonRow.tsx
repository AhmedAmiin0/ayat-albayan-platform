import { Pressable, View } from 'react-native';
import { AppText } from '@ab/mobile-kit';
import type { TodayLesson } from '@/today/lib/today-lesson';
import type { LessonRowProps } from './LessonRow.types';
import { useLessonRow } from './use-lesson-row';

/** The whole row is one button (docs/29 §4); every action is in the sheet. */
export function LessonRow<L extends TodayLesson>(props: LessonRowProps<L>) {
  const r = useLessonRow(props);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={r.a11yLabel}
      onPress={r.open}
      style={r.pressStyle}
    >
      <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={r.timeStyle}>
        {r.time}
      </AppText>
      <View style={{ flex: 1 }}>
        <AppText numberOfLines={1} style={r.namesStyle}>
          {r.names}
        </AppText>
        <AppText numberOfLines={1} style={r.subtitleStyle}>
          {r.subtitle}
        </AppText>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          flexShrink: 1,
          maxWidth: '38%',
        }}
      >
        <View style={r.dotStyle} />
        <AppText style={r.statusStyle}>{r.status}</AppText>
      </View>
    </Pressable>
  );
}
