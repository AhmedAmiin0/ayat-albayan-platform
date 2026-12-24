import { BackButton, ScreenHeader } from '@ab/mobile-kit';
import type { BackHeaderProps } from './BackHeader.types';

/** A contacts screen's compact title with its back at the start edge. */
export function BackHeader({ title, onBack, trailing }: BackHeaderProps) {
  return (
    <ScreenHeader
      title={title}
      leading={<BackButton onPress={onBack} />}
      size="h2"
      trailing={trailing}
    />
  );
}
