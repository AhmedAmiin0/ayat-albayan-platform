import { useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { avatarFrame, labelOf } from './avatar-frame';
import type { AvatarProps, AvatarView } from './Avatar.types';

export function useAvatar(props: AvatarProps): AvatarView {
  const [failed, setFailed] = useState<string | null>(null);
  const photo = props.src && failed !== props.src ? props.src : null;
  const label = labelOf(props) && (props.alt ?? t.staffPhoto.photoOf.replace('{name}', props.name));
  return { frame: avatarFrame(props), photo, label, onError: () => setFailed(photo) };
}
