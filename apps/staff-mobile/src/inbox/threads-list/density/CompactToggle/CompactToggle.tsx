import { IconButton, t, useTheme } from '@ab/mobile-kit';
import { DensityIcon } from '@/inbox/shared/chat-icons';
import { useCompactToggle } from './use-compact-toggle';

/** The list's density switch in its header: filled while the compact list is on. */
export function CompactToggle() {
  const { color } = useTheme();
  const toggle = useCompactToggle();
  return (
    <IconButton
      label={t.crm.inbox.density.compact}
      selected={toggle.compact}
      variant={toggle.compact ? 'filled' : 'ghost'}
      onPress={toggle.flip}
    >
      <DensityIcon color={toggle.compact ? color.onLapis : color.ink} />
    </IconButton>
  );
}
