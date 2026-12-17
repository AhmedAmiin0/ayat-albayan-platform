import { useState } from 'react';
import type { ImageLoadEvent } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { photoRatio } from '../photo-ratio';

export function usePhotoBubble() {
  const [open, setOpen] = useState(false);
  const [ratio, setRatio] = useState(1);
  const label = t.studentChannel.kinds.photo;
  const onLoad = (e: ImageLoadEvent) => setRatio(photoRatio(e.nativeEvent.source));
  return { open, setOpen, ratio, label, onLoad };
}
