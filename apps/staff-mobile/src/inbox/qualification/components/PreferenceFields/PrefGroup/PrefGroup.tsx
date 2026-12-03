import { View } from 'react-native';
import { ErrorLine, FormLabel } from '@ab/mobile-kit';
import type { PrefGroupProps } from './PrefGroup.types';

export function PrefGroup({ label, error, children }: PrefGroupProps) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{label}</FormLabel>
      {children}
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
