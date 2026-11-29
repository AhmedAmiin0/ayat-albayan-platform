import type { SalesFamilyStudent, SalesStudentRef, ThreadView } from '@ab/shared';
import type { ReactNode } from 'react';
import type { FlowStart } from '@/features/sales/sales-money/SalesMoneyFlow';
import type { useSalesFamilyState } from './use-sales-family-state';

export interface Opened {
  start: FlowStart;
  studentId?: string;
  renew?: boolean;
}

export type Choice = 'course' | 'trial';

export type LeadThread = ThreadView & { lead_id: string };

export interface SalesFamilyActionsInput {
  thread: ThreadView;
  compact?: boolean;
}

export interface SalesFamilyActions {
  primary: ReactNode;
  /** In order; empty means no menu. */
  items: ReactNode[];
  /** Every dialog (register, check, money, course), rendered outside the menu (they portal). */
  dialogs: ReactNode;
}

export interface ChoiceEntry {
  title: string;
  list: SalesFamilyStudent[];
  open: (s: SalesFamilyStudent) => void;
}

export interface ChoiceSetters {
  setCourse: (id: string) => void;
  setTrialFor: (student: SalesStudentRef) => void;
}

export type SalesFamilyState = ReturnType<typeof useSalesFamilyState>;

export interface ActionSet {
  primary: ReactNode;
  items: ReactNode[];
}

export interface LeadActionsInput {
  thread: ThreadView;
  compact: boolean;
  /** Linking a family needs leads.link_family and the registration check (its picker searches). */
  mayLink: boolean;
  state: SalesFamilyState;
}

export interface FamilyActionsInput {
  students: SalesFamilyStudent[];
  compact: boolean;
  choices: Record<Choice, ChoiceEntry>;
  state: SalesFamilyState;
}

export interface SalesFamilyDialogsProps {
  state: SalesFamilyState;
  thread: ThreadView;
  students: SalesFamilyStudent[];
  canSend: boolean;
  chosen: ChoiceEntry | null;
}
