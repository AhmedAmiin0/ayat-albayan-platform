import { useState } from 'react';
import { t, palette, shape, type, useTheme, pressScale } from '@ab/mobile-kit';
import { problemText } from '@/inbox/messages/photo/MediaNote';
import { useFileOnTap } from '@/inbox/messages/media/use-file-on-tap';
import { videoTile as VIDEO_TILE } from '@ab/catalog';
import type { VideoTileProps } from './VideoTile.types';

const PLAY = 56;

export function useVideoTile({ message: m, phone, kind }: VideoTileProps) {
  const { color, name } = useTheme();
  const { state, open, fail } = useFileOnTap(phone, m.id);
  const [shown, setShown] = useState(false);
  return {
    color,
    state,
    playLabel: t.inbox.playMedia.replace('{kind}', kind),
    ended: state.step === 'problem' ? problemText(state.problem, kind) : null,
    play: () => {
      setShown(true);
      open();
    },
    failed: () => {
      setShown(false);
      fail();
    },
    close: () => setShown(false),
    file: shown && state.step === 'ready' ? state.file : null,
    tileStyle: ({ pressed }: { pressed: boolean }) => ({
      ...VIDEO_TILE,
      maxWidth: '100%' as const,
      borderRadius: shape.radius.md,
      // Black as the viewer; in the dark scheme an edge, or it melts into the bubble.
      backgroundColor: 'black',
      borderWidth: name === 'dark' ? 1 : 0,
      borderColor: color.ruleStrong,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      transform: [{ scale: pressScale(pressed, false) }],
    }),
    playStyle: {
      width: PLAY,
      height: PLAY,
      borderRadius: PLAY / 2,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: color.lapisFill,
    },
    kindStyle: {
      position: 'absolute' as const,
      bottom: 8,
      start: 10,
      fontFamily: type.ui[600],
      fontSize: type.size.xs,
      color: palette.dark.ink,
    },
  };
}
