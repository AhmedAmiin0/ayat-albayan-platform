import { Pressable, View } from 'react-native';
import type { ValueRowProps } from './ValueRow.types';
import { ValueRowBody } from './ValueRowBody';
import { useValueRow } from './use-value-row';

/** The whole row is the 44pt button. */
export function ValueRow(props: ValueRowProps) {
  const { row, name, body } = useValueRow(props);
  if (!props.onPress) {
    return (
      <View accessible accessibilityLabel={name} style={row(false)}>
        <ValueRowBody {...body} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={props.onPress}
      style={({ pressed }) => row(pressed)}
    >
      <ValueRowBody {...body} />
    </Pressable>
  );
}
