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
  return (
    <Pressable
      testID={props.testID}
      accessibilityRole="radio"
      accessibilityLabel={view.label}
      accessibilityState={{ checked: props.selected, disabled: view.disabled }}
      disabled={view.disabled}
      onPress={props.onPress}
      style={view.row}
    >
      {props.leading}
      <View style={words}>
        <View style={titleLine}>
          <AppText style={view.title}>{props.title}</AppText>
          {props.tag === undefined ? null : <AppText style={view.tag}>{props.tag}</AppText>}
        </View>
        {props.subtitle === undefined ? null : (
          <AppText style={view.subtitle}>{props.subtitle}</AppText>
        )}
      </View>
      <View testID="choice-ring" style={view.ring}>
        {props.selected ? <View testID="choice-dot" style={view.dot} /> : null}
      </View>
    </Pressable>
  );
}
