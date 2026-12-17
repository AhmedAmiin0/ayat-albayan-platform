import type { PortalPrepare, PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
  /** The newest sent report's homework and plan (never a draft). */
  prepare: PortalPrepare;
}

/** One line of the report shown on the lesson screen: its label and the teacher's text. */
export interface ReportLine {
  label: string;
  text: string;
}
