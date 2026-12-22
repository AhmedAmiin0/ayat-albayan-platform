export interface RowChip {
  id: string;
  label: string;
  tone: number;
}

export interface RowBodyProps {
  id: string;
  name: string;
  /** The masked number, else a handle, else the no-number word. */
  reach: string;
  /** The owner and the last contact's day. */
  line: string;
  type: string;
  stage: string | null;
  tags: readonly RowChip[];
  /** Absent while ticking: the tick box takes the press. */
  onPress?: (() => void) | undefined;
}
