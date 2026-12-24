import { wordsOf } from '@ab/shared';
import { View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { AppText } from '../../../../../ui';
import { space } from '../../../../../theme';
import { mushafNumber } from '../../../../mushaf/look';
import { TypedWord } from './TypedWord';
import type { TypedVerseProps } from './TypedVerse.types';

/**
 * One verse: its number on its own line, then the sadr, then the ajuz indented from the start.
 * A column, never a row: a number cell beside a growing paragraph takes the whole row under
 * YGErrataAll.
 */
export function TypedVerse({ room, pen, verse, look }: TypedVerseProps) {
  const number = t.bookRoom.typed.verse.replace('{n}', mushafNumber(verse.n));
  const halves = [
    { h: 0 as const, text: verse.sadr, style: look.text },
    { h: 1 as const, text: verse.ajuz, style: [look.text, { paddingStart: space[6] }] },
  ];
  return (
    <View testID={`typed-verse-${verse.n}`} style={{ gap: space[1] }}>
      <AppText style={look.number}>{number}</AppText>
      {halves.map(({ h, text, style }) => (
        <AppText key={h} testID={`typed-half-${verse.n}-${h}`} style={style}>
          {wordsOf(text).map((word, w) => (
            <TypedWord key={w} room={room} pen={pen} at={{ n: verse.n, h, w }} text={word} />
          ))}
        </AppText>
      ))}
    </View>
  );
}
