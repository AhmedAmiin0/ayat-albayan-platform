import { hasChannelMedia } from '@ab/client-core';
import { useState } from 'react';
import { useTheme } from '../../../theme';
import type { ChannelMediaButtonProps } from './ChannelMediaButton.types';

/** Whether this chat has saved media, and its sheet's open state. */
export function useChannelMediaButton({ refs }: ChannelMediaButtonProps) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  return {
    shown: hasChannelMedia(refs.audience),
    open,
    ink: color.ink2,
    show: () => setOpen(true),
    hide: () => setOpen(false),
  };
}
