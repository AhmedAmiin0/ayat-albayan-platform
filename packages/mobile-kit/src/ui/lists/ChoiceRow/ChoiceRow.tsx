import { Pressable, View } from 'react-native';
import { AppText } from '../../primitives/AppText';
import { titleLine, words } from './choice-row.style';
import type { ChoiceRowProps } from './ChoiceRow.types';
import { useChoiceRow } from './use-choice-row';

/**
 * One choice of a list where exactly one is chosen, such as a person with a line about them. The
 * parent is the `radiogroup`; the row is the touch target and the one thing a reader hears.
 */
export function ChoiceRow(props: ChoiceRowProps) {
  const view = useChoiceRow(props);
  const { title, subtitle, leading, tag, selected, onPress, disabled = false, testID } = props;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={view.label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={view.row}
    >
      {leading}
      <View style={words}>
        <View style={titleLine}>
          <AppText style={view.title}>{title}</AppText>
          {tag === undefined ? null : <AppText style={view.tag}>{tag}</AppText>}
        </View>
        {subtitle === undefined ? null : <AppText style={view.subtitle}>{subtitle}</AppText>}
      </View>
      <View testID="choice-ring" style={view.ring}>
        {selected ? <View testID="choice-dot" style={view.dot} /> : null}
      </View>
    </Pressable>
  );
}
