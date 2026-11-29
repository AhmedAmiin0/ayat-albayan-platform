import type { OpenUnpaidPackage } from '@ab/shared';

export interface LinkTargetFieldProps {
  /** The student's open unpaid packages, newest first. */
  open: readonly OpenUnpaidPackage[];
  /** A package id, or NEW_PACKAGE. */
  value: string;
  onChange: (value: string) => void;
}
