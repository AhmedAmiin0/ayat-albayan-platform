import { View } from 'react-native';
import { AppText, NuqtaGlyph, space, type } from '@ab/mobile-kit';
import type { StatusWordsProps } from './StatusWords.types';

/** The row's end: each state as a dot and its word in its tone. */
export function StatusWords({ words }: StatusWordsProps) {
  return (
    <View>
      {words.map(({ word, ink }) => (
        <View key={word} style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
          <NuqtaGlyph shape="fill" color={ink} />
          <AppText
            style={{
              flexShrink: 1,
              fontFamily: type.ui[500],
              fontSize: type.size['2xs'],
              lineHeight: type.lineHeight(type.size['2xs']),
              color: ink,
            }}
          >
            {word}
          </AppText>
        </View>
      ))}
    </View>
  );
}
