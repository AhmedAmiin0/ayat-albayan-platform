import type { ReactNode } from 'react';
import { View } from 'react-native';
import { FormLabel } from '@ab/mobile-kit';

export function PillGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{label}</FormLabel>
      {children}
    </View>
  );
}
