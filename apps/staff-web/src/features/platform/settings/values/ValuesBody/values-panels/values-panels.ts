import type { PanelId, PanelInput, Panels } from './values-panels.types';

const isEmpty = (s: PanelInput) => s.all && s.rowCount === 0 && !s.loading;

const isGroupEmpty = (s: PanelInput) => !s.all && s.rowCount === 0 && !s.busy && !s.customFailed;

const SHOWS: Record<PanelId, (s: PanelInput) => boolean> = {
  loadError: (s) => s.failed,
  customError: (s) => !s.failed && s.customFailed,
  empty: (s) => !s.failed && isEmpty(s),
  groupEmpty: (s) => !s.failed && isGroupEmpty(s),
  table: (s) => !s.failed && !isEmpty(s) && !isGroupEmpty(s) && !s.customFailed,
  clear: (s) => s.all && !isEmpty(s),
};

/** Which parts of the values column show; a failed settings load hides all but its error. */
export function valuesPanels(input: PanelInput): Panels {
  return {
    loadError: SHOWS.loadError(input),
    customError: SHOWS.customError(input),
    empty: SHOWS.empty(input),
    groupEmpty: SHOWS.groupEmpty(input),
    table: SHOWS.table(input),
    clear: SHOWS.clear(input),
  };
}
