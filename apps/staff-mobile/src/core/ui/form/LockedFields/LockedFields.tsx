import { View } from 'react-native';
import type { LockedFieldsProps } from './LockedFields.types';

/** The fields of a form: what is touched while they are saved would be lost with the form. */
export function LockedFields({ locked, children }: LockedFieldsProps) {
  return (
    <View
      pointerEvents={locked ? 'none' : 'auto'}
      style={{ gap: 20, opacity: locked ? 0.6 : 1 }}
      aria-busy={locked}
    >
      {children}
    </View>
  );
}
