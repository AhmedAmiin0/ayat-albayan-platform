import { View } from 'react-native';
import { ErrorLine, FilterPills, FormLabel } from '@ab/mobile-kit';
import type { PickGroupProps } from './PickGroup.types';

/** A labelled radio row of pills with its error line. */
export function PickGroup<V extends string>(props: PickGroupProps<V>) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel required={props.required ?? false}>{props.label}</FormLabel>
      <FilterPills
        role="radiogroup"
        wrap
        accessibilityLabel={props.label}
        items={props.items}
        value={props.value}
        onChange={props.onChange}
      />
      {props.error ? <ErrorLine message={props.error} /> : null}
    </View>
  );
}
