import { t, type ZoomPhotoProps } from '@ab/mobile-kit';
import { openFile } from '@/ui';
import type { ResourceRowProps } from './ResourceRow.types';

const S = () => t.portal.lessonScreen;

/**
 * A picture opens in the app's viewer; any other file, a link or a voice note opens in the phone's
 * own app for it. A file whose signed link failed stays listed, with why, and opens nothing.
 */
export function rowOf({ item }: ResourceRowProps, show: (picture: ZoomPhotoProps) => void) {
  const { url } = item;
  const file = url ? { url, mime: item.mime, title: item.title } : null;
  return {
    subtitle: url ? S().resourceKinds[item.kind] : S().resourceMissing,
    onPress: file ? () => void openFile(file, show).catch(() => undefined) : undefined,
    hint: S().resourceOpen.replace('{title}', item.title),
  };
}
