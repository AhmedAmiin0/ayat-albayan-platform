import type { HrPartState, HrSettingsView } from '@ab/shared';
import type { HrSwitch } from '@ab/settings';

export interface PartsTabProps {
  settings: HrSettingsView;
}

/** What every switch of the page is given. */
export interface PartSwitches {
  /** settings.write: without it every switch is shown and none can be pressed. */
  canWrite: boolean;
  /** What a switch shows: the state being saved, else the stored one. */
  shown: (part: HrSwitch, stored: boolean) => boolean;
  toggle: (part: HrSwitch, on: boolean) => void;
}

/** One list of parts: those under the module's switch, or those that stand alone. */
export interface PartList {
  label: string;
  parts: HrPartState[];
}
