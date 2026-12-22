import { View } from 'react-native';
import { Chevron, Button, t, type } from '@ab/mobile-kit';
import type { StudentFoldProps } from './StudentFold.types';
import { foldedLine } from './student-fold.helpers';

/**
 * One child's package folded to one line over the chat; a tap shows its full lines. The kit
 * button does not shrink, so it sits in a slot that does: on a narrow phone its one-line label
 * ends in an ellipsis instead of running under the subscribe pill.
 */
export function StudentFold({ student, open, onToggle }: StudentFoldProps) {
  const line = foldedLine(student);
  const s = t.inbox.subscription;
  const turn = open ? '180deg' : '0deg';
  return (
    <View testID="student-fold" style={{ flexShrink: 1 }}>
      <Button
        variant="ghost"
        label={line}
        accessibilityLabel={`${open ? s.hidePackage : s.showPackage} — ${line}`}
        icon={(ink) => (
          <View style={{ transform: [{ rotate: turn }] }}>
            <Chevron to="down" color={ink} size={type.size.sm} />
          </View>
        )}
        onPress={onToggle}
      />
    </View>
  );
}
