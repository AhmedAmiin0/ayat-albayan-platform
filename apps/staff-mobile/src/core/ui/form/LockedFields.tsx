import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

interface LockedFieldsProps {
  locked: boolean;
}

/** The fields of a form: what is touched while they are saved would be lost with the form. */
export function LockedFields({ locked, children }: PropsWithChildren<LockedFieldsProps>) {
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
