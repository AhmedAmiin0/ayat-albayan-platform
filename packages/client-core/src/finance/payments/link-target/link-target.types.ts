import type { OpenUnpaidPackage } from '@ab/shared';

/** Her pick, kept with the student it was made for: another student starts preselected again. */
export interface TargetPick {
  studentId: string;
  id: string;
}

export interface LinkTarget {
  /** The student's open unpaid packages, newest first. */
  open: readonly OpenUnpaidPackage[];
  /** The package the link pays; null = a new package. */
  pkg: OpenUnpaidPackage | null;
  /** The chosen option: the package id, or NEW_PACKAGE. */
  value: string;
}

export interface LinkPrice {
  reference: number;
  currency: string;
}

/** What a card link needs of an existing unpaid package: its id, student, price and currency. */
export interface ExistingLinkPackage {
  id: string;
  studentId: string;
  price: number;
  currency: string;
}
