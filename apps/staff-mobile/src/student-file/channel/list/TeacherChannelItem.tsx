import type { TeacherChannelRow } from '@ab/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import {
  type,
  useTheme,
  AppText,
  Avatar,
  ListRow,
  LivePill,
  chatRowTime,
  phoneTz,
  useClockCycle,
  useNow,
} from '@ab/mobile-kit';
import { CountBadge } from './CountBadge';
import { previewOf } from './teacher-row';

/** `live`: the student's lesson runs now (the row's live pill). */
export function TeacherChannelItem({ item, live }: { item: TeacherChannelRow; live: boolean }) {
  const { color } = useTheme();
  const cycle = useClockCycle();
  const now = useNow();
  const unread = item.unread > 0;
  const time = chatRowTime(item.last_message?.created_at, { now, tz: phoneTz(), cycle });
  const timeStyle = {
    fontFamily: type.ui[unread ? 600 : 500],
    fontSize: type.size['2xs'],
    color: unread ? color.lapis : color.ink3,
  };
  return (
    <ListRow
      leading={<Avatar name={item.student_name} size="row" decorative />}
      title={item.student_name}
      meta={item.student_code}
      subtitle={previewOf(item)}
      trailing={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {time ? <AppText style={timeStyle}>{time}</AppText> : null}
          {unread ? <CountBadge n={item.unread} /> : null}
          {live ? <LivePill /> : null}
        </View>
      }
      onPress={() => router.push(`/teacher/messages/${item.student_id}`)}
    />
  );
}
