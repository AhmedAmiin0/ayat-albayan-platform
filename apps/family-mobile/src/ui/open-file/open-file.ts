import { Linking } from 'react-native';
import type { ZoomPhotoProps } from '@ab/mobile-kit';
import type { OpenedFile } from './open-file.types';

/** What React Native's Image draws on both platforms; anything else is not a picture here. */
const PICTURES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const isPicture = (mime: string | null): boolean => PICTURES.has(mime ?? '');

/**
 * A picture stays inside the app (its viewer, where screenshots stay blocked); any other file or
 * link goes to the phone's own app for it, as before.
 */
export async function openFile(
  file: OpenedFile,
  show: (picture: ZoomPhotoProps) => void,
): Promise<void> {
  if (isPicture(file.mime)) {
    show({ uri: file.url, label: file.title });
    return;
  }
  await Linking.openURL(file.url);
}
