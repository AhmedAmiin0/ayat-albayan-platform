import { Pill } from '@ab/web-kit/components/ui/surface/pill';
import type { Props } from './VideoChip.types';
import { videoChipText } from './video-chip.helpers';

/** Shown beside the title when the lesson's recording is a video. */
export function VideoChip({ view }: Props) {
  const text = videoChipText(view);
  if (!text) return null;
  return <Pill tone="neutral">{text}</Pill>;
}
