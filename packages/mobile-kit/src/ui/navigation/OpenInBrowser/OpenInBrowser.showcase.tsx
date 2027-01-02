import { View } from 'react-native';
import { space } from '../../../theme';
import { OpenInBrowser } from './OpenInBrowser';

const LINK = 'https://app.ayatalbayan.com/meeting/1';

/**
 * The button as the one way on, beside another, and under a sign-in form, in Arabic (RTL), then in
 * an LTR frame. The kit reads the scheme and the font scale from the device, so dark and a large
 * font are seen by switching them there; no motion, so reduced motion needs no variant. It is a kit
 * Button: a button role, its words as the spoken label and a 48 pt target. Where no browser opens,
 * a press shows the error line.
 */
export function OpenInBrowserShowcase() {
  return (
    <View style={{ gap: space[2] }}>
      <OpenInBrowser url={LINK} variant="primary" />
      <OpenInBrowser url={LINK} variant="secondary" />
      <OpenInBrowser url={LINK} variant="ghost" />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <OpenInBrowser url={LINK} variant="ghost" />
      </View>
    </View>
  );
}
