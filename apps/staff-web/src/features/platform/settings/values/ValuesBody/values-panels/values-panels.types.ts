export interface PanelInput {
  all: boolean;
  rowCount: number;
  loading: boolean;
  busy: boolean;
  failed: boolean;
  customFailed: boolean;
}

export type PanelId = 'loadError' | 'customError' | 'empty' | 'groupEmpty' | 'table' | 'clear';

export type Panels = Record<PanelId, boolean>;
