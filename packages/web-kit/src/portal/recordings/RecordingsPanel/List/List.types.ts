import type { PortalRecording, PortalRecordings } from '@ab/shared';
import type { Props as PanelProps } from '@ab/web-kit/portal/recordings/RecordingsPanel/RecordingsPanel.types';

export interface Props extends PanelProps {
  data: PortalRecordings;
}

export interface MonthRows {
  month: string;
  name: string;
  rows: PortalRecording[];
}
