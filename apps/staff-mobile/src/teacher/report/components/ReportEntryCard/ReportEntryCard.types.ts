import type { ReportFormEntry, ReportFormResponse } from '@ab/shared';
import type { RefObject } from 'react';
import type { ScrollView } from 'react-native';

export interface ReportEntryCardProps {
  form: ReportFormResponse;
  entry: ReportFormEntry;
  tz: string;
  /** The form's ScrollView: a failed send scrolls to the first invalid question. */
  scroll?: RefObject<ScrollView | null>;
}
