import { View } from 'react-native';
import { IconButton, IconLine, space, useTheme } from '@ab/mobile-kit';
import { JoinClassroomButton } from '@/classroom';
import { MORE_GLYPH } from './slim-foot.helpers';
import type { SlimFootProps } from './SlimFoot.types';
import { useSlimFoot } from './use-slim-foot';

/**
 * A list row's one action line: the live join, else the lead, and ⋯ that opens the details
 * sheet with every other action. One sheet per screen, never one native host per row.
 */
export function SlimFoot({ lesson, lead, onOpen }: SlimFootProps) {
  const { color } = useTheme();
  const foot = useSlimFoot(lesson);
  return (
    <View
      testID="lesson-row-foot"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
    >
      <View style={{ flex: 1 }}>
        {foot.live ? <JoinClassroomButton lesson={lesson} only="open" /> : lead}
      </View>
      <IconButton label={foot.more} onPress={() => onOpen(lesson)}>
        <IconLine d={MORE_GLYPH} color={color.lapis} />
      </IconButton>
    </View>
  );
}
