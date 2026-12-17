import {
  createMushafPen,
  useMushafFont,
  useMushafPageText,
  useMushafStatus,
} from '@ab/client-core/mushaf';
import { MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import { useState } from 'react';
import type { MushafStageProps } from './MushafStage.types';

/** Ready once the page text is read and the font is settled (loaded, or failed to a fallback). */
export function useMushafStage({ room }: MushafStageProps) {
  const status = useMushafStatus(room.mushaf);
  const [pen] = useState(() => createMushafPen(room.mushaf));
  const text = useMushafPageText(room.mushaf, room.files);
  const font = useMushafFont(room.font);
  return {
    page: status.page,
    pen,
    text: text.data,
    face: font.isSuccess ? MUSHAF_FONT_FAMILY : undefined,
    ready: text.isSuccess && !font.isPending,
    failed: text.isError,
    retry: () => void text.refetch(),
  };
}
