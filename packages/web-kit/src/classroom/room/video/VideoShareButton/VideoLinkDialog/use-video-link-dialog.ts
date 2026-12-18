import { parseVideoLink } from '@ab/shared/video';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { VideoLinkDialogProps } from './VideoLinkDialog.types';

export function useVideoLinkDialog({ onPlay, onClose }: VideoLinkDialogProps) {
  const [text, setText] = useState('');
  const source = parseVideoLink(text);
  const refused = text.trim() !== '' && source === null;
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
    source,
    error: refused ? t.classroom.video.unsupported : undefined,
    submit,
  };
}
