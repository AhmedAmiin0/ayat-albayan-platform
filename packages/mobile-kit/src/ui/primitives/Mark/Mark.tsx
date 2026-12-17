import { Image } from 'react-native';
import { markA11y, markImage } from './mark.helpers';
import type { MarkProps } from './Mark.types';

export function Mark({ size = 28, labelled = false }: MarkProps) {
  return (
    <Image
      {...markImage(size)}
      resizeMode="contain"
      style={{ width: size, height: size }}
      {...markA11y(labelled)}
    />
  );
}
