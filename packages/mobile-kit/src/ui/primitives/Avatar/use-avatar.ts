import { useState } from 'react';
import { useTheme } from '../../../theme';
import { DIAMETER, avatarA11y, frameOf, shownPhoto, toneOf } from './avatar.helpers';
import type { AvatarProps } from './Avatar.types';

export function useAvatar({ name, id, src, size = 'md', decorative = false }: AvatarProps) {
  const theme = useTheme();
  const [failed, setFailed] = useState<string | null>(null);
  const photo = shownPhoto(src, failed);
  return {
    theme,
    size,
    frame: frameOf(theme, DIAMETER[size]),
    a11y: avatarA11y(name, decorative),
    photo,
    onError: () => setFailed(photo),
    background: toneOf(theme, id || name),
  };
}
