import { View } from 'react-native';
import { type, AppText } from '@ab/mobile-kit';
import type { StatusWordsProps } from './StatusWords.types';

export function StatusWords({ words }: StatusWordsProps) {
  return (
    <View style={{ flexShrink: 1, maxWidth: '38%' }}>
      {words.map(({ word, tone }) => (
        <View key={word} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: tone }} />
          <AppText
            style={{
              flexShrink: 1,
              fontFamily: type.ui[500],
              fontSize: 12,
              lineHeight: 18,
              color: tone,
            }}
          >
            {word}
          </AppText>
        </View>
      ))}
    </View>
  );
}
