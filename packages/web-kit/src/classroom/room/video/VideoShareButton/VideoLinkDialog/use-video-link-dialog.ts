import { parseVideoLink } from '@ab/shared/video';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { VideoLinkDialogProps } from './VideoLinkDialog.types';

export function useVideoLinkDialog({ onPlay, onClose }: VideoLinkDialogProps) {
  const [text, setText] = useState('');
  // The refusal waits until the box is left, so a link typed by hand is not called wrong early.
  const [left, setLeft] = useState(false);
  const source = parseVideoLink(text);
  const refused = left && text.trim() !== '' && source === null;
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!source) return;
    onPlay(source);
    onClose();
  };
  return {
    formId: useId(),
    text,
    setText,
    leave: () => setLeft(true),
    source,
    error: refused ? t.classroom.video.unsupported : undefined,
    submit,
  };
}
