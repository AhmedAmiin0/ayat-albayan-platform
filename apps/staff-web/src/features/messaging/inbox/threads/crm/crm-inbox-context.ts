import type { CrmInboxNote } from '@ab/shared';
import { createContext, use } from 'react';
import type { CrmScope } from './crm-inbox.types';

const noop = () => undefined;

// Outside the inbox page (a test, a lone pane) the section counts as off.
export const CrmScopeContext = createContext<CrmScope>({
  on: false,
  preview: undefined,
  setPreview: noop,
  opened: null,
  open: noop,
});

export const useCrmScope = (): CrmScope => use(CrmScopeContext);

// The open chat's internal notes for its log; none outside a gated chat (or while off).
export const CrmNotesContext = createContext<readonly CrmInboxNote[]>([]);

export const useLogNotes = (): readonly CrmInboxNote[] => use(CrmNotesContext);
