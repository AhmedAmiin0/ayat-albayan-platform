import { girlsLine } from '@ab/client-core';
import { View } from 'react-native';
import { space, t, WarnLine } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import type { GirlsLineProps } from './GirlsLine.types';

/** Over the whole list: how many girls a man teaches now, and the way to see them (R-OPEN-02). */
export function GirlsLine({ answer, isFilterOn, onShow }: GirlsLineProps) {
  const line = girlsLine(answer, { isFilterOn, words: t.genderRule });
  if (line === undefined) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <View style={{ flex: 1 }}>
        <WarnLine message={line} />
      </View>
      <PillButton label={t.genderRule.showThem} onPress={onShow} />
    </View>
  );
}
