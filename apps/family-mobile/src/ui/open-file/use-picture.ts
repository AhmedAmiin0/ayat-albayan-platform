import { useState } from 'react';
import type { ZoomPhotoProps } from '@ab/mobile-kit';

/** The picture open in the app's viewer, if any. */
export function usePicture() {
  const [picture, setPicture] = useState<ZoomPhotoProps | null>(null);
  return { picture, show: setPicture, close: () => setPicture(null) };
}
