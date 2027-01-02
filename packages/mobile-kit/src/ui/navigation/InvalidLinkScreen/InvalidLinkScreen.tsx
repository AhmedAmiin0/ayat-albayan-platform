import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../../../lib/i18n/i18n';
import { space } from '../../../theme';
import { EmptyMark } from '../../feedback/EmptyState';
import { Button } from '../../primitives/Button';
import { OpenInBrowser } from '../OpenInBrowser';
import { InvalidLinkCopy } from './InvalidLinkCopy';
import type { InvalidLinkScreenProps } from './InvalidLinkScreen.types';
import { useInvalidLinkScreen } from './use-invalid-link-screen';

/**
 * docs/72 Part 6: a claimed link the app cannot show. A link route has no tab bar under it, so
 * the screen owns the bottom inset too; its own scroll view (Screen's scroll body cannot centre)
 * keeps the buttons reachable at a large font scale.
 */
export function InvalidLinkScreen(props: InvalidLinkScreenProps) {
  const { color, body, retry, signOut } = useInvalidLinkScreen(props);
  return (
    <SafeAreaView
      testID="invalid-link-screen"
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: color.margin }}
    >
      <ScrollView
        testID="invalid-link-scroll"
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: space[5],
          padding: space[6],
        }}
      >
        <EmptyMark />
        <InvalidLinkCopy body={body} />
        <View style={{ alignSelf: 'stretch', gap: space[2] }}>
          {retry ? <Button variant="primary" label={t.mobile.retry} onPress={retry} /> : null}
          <OpenInBrowser url={props.url} variant={retry ? 'secondary' : 'primary'} />
          {signOut ? (
            <Button variant="secondary" label={t.appLinks.signOut} onPress={signOut} />
          ) : null}
          <Button variant="ghost" label={t.appLinks.home} onPress={props.onHome} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
