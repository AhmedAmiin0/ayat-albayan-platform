import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { ResourceRowProps } from './ResourceRow.types';

const S = () => t.portal.lessonScreen;

/**
 * A file, link or voice note opens in the phone's own app for it (the browser, the player); a
 * file whose signed link failed stays listed, with why, and opens nothing.
 */
export function rowOf({ item }: ResourceRowProps) {
  const { url } = item;
  return {
    subtitle: url ? S().resourceKinds[item.kind] : S().resourceMissing,
    onPress: url ? () => void Linking.openURL(url) : undefined,
    hint: S().resourceOpen.replace('{title}', item.title),
  };
}
