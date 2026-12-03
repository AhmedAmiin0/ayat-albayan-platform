import { fillSlots } from '@ab/client-core';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import type { TrackNoteProps } from './TrackNote.types';

export function useTrackNote({ kind }: Pick<TrackNoteProps, 'kind'>) {
  const v2 = t.reports.v2;
  return {
    id: useId(),
    label: fillSlots(v2.trackNote, { track: v2.segment[kind] }),
    placeholder: v2.trackNotePlaceholder,
  };
}
