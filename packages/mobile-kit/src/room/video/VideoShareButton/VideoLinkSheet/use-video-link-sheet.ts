import { parseVideoLink } from '@ab/shared/video';
import { useState } from 'react';
import { linkPreview } from './link-preview.helpers';
import type { VideoLinkSheetProps } from './VideoLinkSheet.types';

export function useVideoLinkSheet({ onPlay, onClose }: VideoLinkSheetProps) {
  const [text, setText] = useState('');
  const source = parseVideoLink(text);
  const refused = text.trim() !== '' && source === null;
  const preview = linkPreview(source);
  const start = () => {
    if (!source) return;
    onPlay(source);
    setText('');
    onClose();
  };
  return { text, setText, source, refused, preview, start };
}
