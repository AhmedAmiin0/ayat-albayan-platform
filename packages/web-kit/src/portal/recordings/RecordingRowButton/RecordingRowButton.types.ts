import type { PortalRecording, PortalStudent } from '@ab/shared';

export interface Props {
  row: PortalRecording;
  student: PortalStudent;
  parts: number;
  picked: boolean;
  /** One of the lesson's parts sounds now. */
  playing: boolean;
  /** Some rows are video, so each row then says video or audio. */
  marks: boolean;
  onPick: () => void;
}

export interface MediaWords {
  mark: string;
  heard: string;
}
