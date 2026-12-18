import { parseVideoLink } from '@ab/shared/video';
import { useState } from 'react';
import { linkPreview } from './link-preview.helpers';
import type { VideoLinkSheetProps } from './VideoLinkSheet.types';

export function useVideoLinkSheet({ onPlay, onClose }: VideoLinkSheetProps) {
  const [text, setText] = useState('');
  // The refusal waits until the box is left, so a link typed by hand is not called wrong early.
  const [left, setLeft] = useState(false);
  const source = parseVideoLink(text);
  const refused = left && text.trim() !== '' && source === null;
  const preview = linkPreview(source);
  const start = () => {
    if (!source) return;
    onPlay(source);
    setText('');
    onClose();
  };
  return { text, setText, leave: () => setLeft(true), source, refused, preview, start };
}
