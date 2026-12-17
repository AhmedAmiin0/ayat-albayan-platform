import { CHANNEL_BODY_MAX } from '@ab/shared';
import { useState, type SubmitEvent } from 'react';
import type { Props } from './ChannelEditForm.types';

export function useChannelEditForm({
  initial,
  pending,
  onSave,
}: Pick<Props, 'initial' | 'pending' | 'onSave'>) {
  const [text, setText] = useState(initial);
  const body = text.trim();
  const invalid = !body || body.length > CHANNEL_BODY_MAX || body === initial.trim();
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!invalid && !pending) onSave(body);
  };
  return { text, setText, invalid, submit };
}
