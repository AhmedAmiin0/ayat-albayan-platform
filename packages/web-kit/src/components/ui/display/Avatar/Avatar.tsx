import { cn } from '@ab/web-kit/lib/utils';
import type { AvatarProps } from './Avatar.types';
import { Initials } from './Initials';
import { useAvatar } from './use-avatar';

/**
 * A person's photo in a round frame (docs/07 §4), or one consistent initials circle: the name's
 * initials (avatarInitials) in `ink` on the person's tone, a hairline around both. A photo that
 * fails to load falls back to the initials; no letter shows the person glyph. Students, guardians
 * and WhatsApp contacts never get `src`.
 */
export function Avatar(props: AvatarProps) {
  const { frame, photo, label, onError } = useAvatar(props);
  if (!photo) return <Initials props={props} frame={frame} />;
  return (
    <span className={cn(frame, 'bg-sunk')} aria-hidden={label ? undefined : true}>
      <img
        src={photo}
        alt={label}
        onError={onError}
        className="size-full rounded-full object-cover"
      />
    </span>
  );
}
