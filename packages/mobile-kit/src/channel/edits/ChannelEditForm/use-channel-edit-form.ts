import { CHANNEL_BODY_MAX } from '@ab/shared';
import { useState } from 'react';
import { t } from '../../../lib/i18n/i18n';
import type { ChannelEditFormProps } from './ChannelEditForm.types';

export function useChannelEditForm({
  initial,
  problem,
}: Pick<ChannelEditFormProps, 'initial' | 'problem'>) {
  const [text, setText] = useState(initial);
  const body = text.trim();
  const tooLong = body.length > CHANNEL_BODY_MAX;
  const over = tooLong ? t.studentChannel.tooLong.replace('{n}', String(CHANNEL_BODY_MAX)) : null;
  const note = problem ?? over;
  return { text, setText, body, tooLong, note };
}
