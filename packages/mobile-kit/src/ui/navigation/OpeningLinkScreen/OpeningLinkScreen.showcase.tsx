import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space } from '../../../theme';
import { OpeningLinkScreen } from './OpeningLinkScreen';

const noop = () => undefined;

/**
 * A lesson's link in Arabic (RTL) and a meeting's in an LTR frame. The kit reads the scheme, the
 * font scale and Reduce Motion from the device, so dark, a large font and a still placeholder are
 * seen by switching them there. The sentence is a polite live region, the placeholder is hidden
 * from screen readers, and the one action is a kit Button with its role, label and 48 pt target.
 */
export function OpeningLinkScreenShowcase() {
  return (
    <View style={{ gap: space[4], minHeight: '100%' }}>
      <View style={{ flex: 1 }}>
        <OpeningLinkScreen text={t.appLinks.openingLesson} onHome={noop} />
      </View>
      <View testID="showcase-ltr" style={{ flex: 1, direction: 'ltr' }}>
        <OpeningLinkScreen text={t.appLinks.openingMeeting} onHome={noop} />
      </View>
    </View>
  );
}
