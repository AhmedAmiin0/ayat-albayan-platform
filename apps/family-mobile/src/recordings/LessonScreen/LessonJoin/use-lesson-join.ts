import { Linking } from 'react-native';
import { useFamilyClock, useJoinTarget } from '@/portal';
import type { LessonJoinProps } from './LessonJoin.types';
import { joinView } from './lesson-join.helpers';

export function useLessonJoin({ lessonId }: LessonJoinProps) {
  const target = useJoinTarget(lessonId).data;
  const clock = { ...useFamilyClock(), tz: target?.tz ?? 'UTC' };
  const { url, note } = joinView(target, clock);
  const onJoin = url === null ? null : () => void Linking.openURL(url);
  return { note, onJoin };
}
