import type { SubmitEvent } from 'react';
import { useComposer } from '@ab/web-kit/components/channel/composer/use-composer';
import type { ChannelComposerProps } from './ChannelComposer.types';

export function useChannelComposer(props: ChannelComposerProps) {
  const s = useComposer(props);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    s.sendText();
  };
  const empty = s.round === 'send' && s.text.trim() === '';
  const recording = s.mic.state === 'recording';
  return { s, submit, empty, recording };
}
