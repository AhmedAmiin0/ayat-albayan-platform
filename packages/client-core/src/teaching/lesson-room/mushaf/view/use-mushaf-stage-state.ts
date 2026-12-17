import { useState } from 'react';
import { createMushafPen } from '../mushaf-pen';
import { useMushafFont, useMushafPageText } from '../pages';
import { useMushafStatus } from '../store';
import type { MushafStageState, StageRoom } from './view.types';

/** The stage's page, pen, text and font; ready once the text is read and the font settled. */
export function useMushafStageState(room: StageRoom): MushafStageState {
  const status = useMushafStatus(room.mushaf);
  const [pen] = useState(() => createMushafPen(room.mushaf));
  const text = useMushafPageText(room.mushaf, room.files);
  const font = useMushafFont(room.font);
  return {
    page: status.page,
    pen,
    text: text.data,
    fontReady: font.isSuccess,
    fontFailed: font.isError,
    retryFont: () => void font.refetch(),
    ready: text.isSuccess && !font.isPending,
    failed: text.isError,
    retry: () => void text.refetch(),
  };
}
