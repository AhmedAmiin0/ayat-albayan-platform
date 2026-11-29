import { useState } from 'react';
import { useAttach } from '../use-attach';
import { useComposer } from '../use-composer';
import { useEmojiPanel } from '../use-emoji-panel';
import { useRecording } from '../use-recording';
import type { ChannelComposerProps } from './ChannelComposer.types';

/** Attach and the microphone show only where the app gives the port. */
export function useChannelComposer({ refs, replyTo, onReplyDone }: ChannelComposerProps) {
  const [sheet, setSheet] = useState(false);
  const reply = { id: replyTo?.id ?? null, done: onReplyDone };
  const box = useComposer(refs, reply);
  const files = useAttach(refs, reply);
  const voice = useRecording(files.sendFile);
  const emoji = useEmojiPanel();
  const openSheet = files.any ? () => setSheet(true) : undefined;
  const closeSheet = () => setSheet(false);
  return { sheet, openSheet, closeSheet, box, files, voice, emoji };
}
