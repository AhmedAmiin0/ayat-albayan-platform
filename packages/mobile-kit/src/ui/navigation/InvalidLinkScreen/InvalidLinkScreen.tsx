import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, type } from '../../../theme';
import { Button } from '../../primitives/Button';
import { AppText } from '../../primitives/AppText';
import { BrokenLinkMark } from './BrokenLinkMark';
import type { InvalidLinkScreenProps } from './InvalidLinkScreen.types';
import { useInvalidLinkScreen } from './use-invalid-link-screen';

/**
 * docs/72 Part 6: a claimed link the app cannot show (unknown, expired, malformed). The web page
 * may still answer it, so the one primary action opens the same link in a browser tab.
 */
export function InvalidLinkScreen(props: InvalidLinkScreenProps) {
  const { color, openInBrowser } = useInvalidLinkScreen(props);
  return (
    <View
      testID="invalid-link-screen"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space[5],
        paddingHorizontal: space[6],
        backgroundColor: color.margin,
      }}
    >
      <BrokenLinkMark color={color.gold} />
      <View style={{ alignItems: 'center', gap: space[2] }}>
        <AppText
          accessibilityRole="header"
          style={{
            fontFamily: type.display,
            fontSize: type.size.h4,
            lineHeight: type.lineHeight(type.size.h4, true),
            color: color.ink,
            textAlign: 'center',
          }}
        >
          {t.appLinks.invalidTitle}
        </AppText>
        <AppText
          style={{
            fontFamily: type.ui[400],
            fontSize: type.size.body,
            lineHeight: type.lineHeight(type.size.body),
            color: color.ink2,
            textAlign: 'center',
          }}
        >
          {t.appLinks.invalidBody}
        </AppText>
      </View>
      <View style={{ alignSelf: 'stretch', gap: space[2] }}>
        <Button variant="primary" label={t.appLinks.openInBrowser} onPress={openInBrowser} />
        <Button variant="ghost" label={t.appLinks.home} onPress={props.onHome} />
      </View>
    </View>
  );
}
