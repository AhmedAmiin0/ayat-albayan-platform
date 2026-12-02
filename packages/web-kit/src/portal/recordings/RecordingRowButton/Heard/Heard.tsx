import { listenText } from '@ab/client-core';
import { Pill } from '@ab/web-kit/components/ui/surface/pill';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './Heard.types';

/** Where the listener stopped; a never-heard lesson gets a new pill. */
export function Heard({ state, heard }: Props) {
  const text = listenText(state, { ...t.lessonFiles, heard });
  if (state.kind === 'new') return <Pill tone="act">{text}</Pill>;
  return <span className="text-xs text-ink-3">{text}</span>;
}
