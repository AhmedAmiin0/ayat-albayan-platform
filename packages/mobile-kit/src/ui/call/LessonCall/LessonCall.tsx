import { Text, View } from 'react-native';
import type { LessonCallProps } from './LessonCall.types';

export function LessonCall({ callerName }: LessonCallProps) {
  return (
    <View>
      <Text>{callerName}</Text>
    </View>
  );
}
