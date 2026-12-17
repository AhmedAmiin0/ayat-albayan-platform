import { surahName } from '@ab/shared';
import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { AppText } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import type { SurahTitleProps } from './SurahTitle.types';

/** The framed surah heading of the printed page (gold is ornament here, never an action). */
export function SurahTitle({ surah, face }: SurahTitleProps) {
  const { color } = useTheme();
  return (
    <View
      style={{
        borderWidth: shape.stroke.bold,
        borderColor: color.gold,
        borderRadius: shape.radius.md,
        paddingVertical: space[1],
      }}
    >
      <AppText
        accessibilityRole="header"
        style={{
          textAlign: 'center',
          fontFamily: face,
          fontSize: type.size.h4,
          lineHeight: type.lineHeight(type.size.h3),
          color: color.goldOnCover,
        }}
      >
        {t.mushaf.surahTitle.replace('{name}', surahName(surah, locale))}
      </AppText>
    </View>
  );
}
