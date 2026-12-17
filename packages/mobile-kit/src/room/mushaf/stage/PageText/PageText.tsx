import { View } from 'react-native';
import { AppText } from '../../../../ui';
import { space } from '../../../../theme';
import { AyahEnd } from '../AyahEnd';
import { PageWord } from '../PageWord';
import { SurahTitle } from '../SurahTitle';
import type { PageTextProps } from './PageText.types';
import { usePageText } from './use-page-text';

/** The page as flowing, justified right-to-left text in the mushaf font. */
export function PageText(props: PageTextProps) {
  const p = usePageText(props);
  return (
    <View style={{ gap: space[4] }}>
      {p.sections.map((section) => (
        <View key={section.key} style={{ gap: space[3] }}>
          {section.surah === null ? null : <SurahTitle surah={section.surah} face={props.face} />}
          {section.basmala === null ? null : (
            <AppText style={[p.text, { textAlign: 'center' }]}>{section.basmala}</AppText>
          )}
          <AppText style={[p.text, { textAlign: 'justify' }]}>
            {section.items.map((item) =>
              item.type === 'word' ? (
                <PageWord
                  key={item.key}
                  room={props.room}
                  pen={props.pen}
                  word={item.key}
                  text={item.text}
                />
              ) : (
                <AyahEnd
                  key={item.key}
                  room={props.room}
                  pen={props.pen}
                  surah={item.surah}
                  ayah={item.ayah}
                />
              ),
            )}
          </AppText>
        </View>
      ))}
    </View>
  );
}
