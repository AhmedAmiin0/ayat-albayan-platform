import { useStore } from 'zustand';
import type { MushafTool } from './mushaf-pen.schemas';
import type { MushafPen } from './mushaf-pen.types';

/** The tool this viewer has picked (the tools panel; the words never read it). */
export function useMushafTool(pen: MushafPen): MushafTool {
  return useStore(pen.state, (s) => s.tool);
}
