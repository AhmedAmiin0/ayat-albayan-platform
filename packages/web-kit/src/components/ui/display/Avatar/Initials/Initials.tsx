import { avatarInitials } from '@ab/shared';
import { avatarTone } from '@ab/catalog';
import { labelOf } from '@ab/web-kit/components/ui/display/Avatar/avatar-frame';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { cn } from '@ab/web-kit/lib/utils';
import type { InitialsProps } from './Initials.types';

/**
 * The initials on the person's tone (`var(--avatar-1…6)`, styles/avatar-tones.css), or the glyph.
 */
export function Initials({ props, frame }: InitialsProps) {
  const tone = avatarTone(props.id || props.name) + 1;
  const label = labelOf(props);
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      data-avatar-tone={tone}
      style={{ backgroundColor: `var(--avatar-${tone})` }}
      className={cn(frame, 'leading-none font-bold text-ink')}
    >
      {avatarInitials(props.name) || <Icon name="teacher" className="size-[55%] text-ink-2" />}
    </span>
  );
}
