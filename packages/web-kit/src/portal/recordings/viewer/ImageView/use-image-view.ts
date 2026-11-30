import { ZOOM, zoomBy } from '@ab/client-core';
import { useState } from 'react';

export function useImageView() {
  const [zoom, setZoom] = useState<number>(ZOOM.start);
  const [broken, setBroken] = useState(false);
  const step = (direction: 1 | -1) => () => setZoom(zoomBy(zoom, direction));
  return { zoom, broken, setBroken, step };
}
