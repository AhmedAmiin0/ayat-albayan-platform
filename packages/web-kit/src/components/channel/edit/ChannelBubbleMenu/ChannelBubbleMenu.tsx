import { offersAny } from '@ab/client-core';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { ChannelMenuItems } from '@ab/web-kit/components/channel/edit/ChannelMenuItems';
import type { Props } from './ChannelBubbleMenu.types';
import { useChannelBubbleMenu } from './use-channel-bubble-menu';

/** Shown on hover and focus, always on touch; Esc and a pick return focus to the trigger. */
export function ChannelBubbleMenu({ offers, mine, onPick }: Props) {
  const { open, setOpen, boxRef, triggerRef, close } = useChannelBubbleMenu();
  if (!offersAny(offers)) return null;
  return (
    <div
      ref={boxRef}
      className={cn(
        'relative shrink-0 self-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
        'pointer-coarse:opacity-100',
        open && 'opacity-100',
      )}
    >
      <IconButton
        ref={triggerRef}
        label={t.studentChannel.actions.menu}
        aria-expanded={open}
        className="ab-press rounded-full"
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
      </IconButton>
      {open && (
        <ChannelMenuItems
          offers={offers}
          mine={mine}
          onEscape={() => close(true)}
          onPick={(what) => {
            close(true);
            onPick(what);
          }}
        />
      )}
    </div>
  );
}
