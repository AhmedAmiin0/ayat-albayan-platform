import type { AyahKey, WordKey } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { MushafTool } from './mushaf-pen.schemas';

export interface MushafPenState {
  tool: MushafTool;
}

/**
 * What a tap on the page does for one viewer: the chosen tool turns a tap into a store action.
 * The words never subscribe to the tool, so picking another tool re-renders no word.
 */
export interface MushafPen {
  readonly state: StoreApi<MushafPenState>;
  pick(tool: MushafTool): void;
  tapWord(word: WordKey): void;
  /** The ayah end mark: shading on or off whatever the tool. */
  tapAyah(ayah: AyahKey): void;
}

/** Which tools a viewer gets: from useMushafStatus. */
export interface PenAccess {
  leads: boolean;
  canPoint: boolean;
}
