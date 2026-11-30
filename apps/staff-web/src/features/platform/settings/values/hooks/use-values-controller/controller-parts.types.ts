import type { AcademySettings, SettingKey } from '@ab/settings';
import type { Dispatch, SetStateAction } from 'react';
import type { SettingsForm } from '@/features/platform/settings/registry-form/settings-form';
import type { RowSaves, SaveInput } from '@/features/platform/settings/values/hooks/use-row-saves';
import type { ValueDrafts } from '@/features/platform/settings/values/hooks/use-value-drafts';
import type {
  ControllerInput,
  History,
  PendingConfirm,
  SavedNote,
} from './use-values-controller.types';

export interface ControllerState {
  pending: PendingConfirm | null;
  setPending: (pending: PendingConfirm | null) => void;
  note: SavedNote | null;
  setNote: (note: SavedNote | null) => void;
  history: History;
  setHistory: Dispatch<SetStateAction<History>>;
  said: string;
  setSaid: (said: string) => void;
}

export type Commit = (key: SettingKey, save: SaveInput) => Promise<void>;

export type SaveForm = (key: SettingKey, form: SettingsForm, version?: number) => void;

export interface CommitContext {
  settings: AcademySettings;
  saves: RowSaves;
  raw: ValueDrafts;
  state: ControllerState;
}

export interface SaveFormContext {
  settings: AcademySettings;
  canWrite: boolean;
  state: ControllerState;
  commit: Commit;
}

export interface ApiContext {
  input: ControllerInput;
  saves: RowSaves;
  raw: ValueDrafts;
  drafts: ValueDrafts;
  state: ControllerState;
  saveForm: SaveForm;
}
