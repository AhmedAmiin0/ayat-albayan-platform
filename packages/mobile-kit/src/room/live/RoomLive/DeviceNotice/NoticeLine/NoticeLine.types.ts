export interface NoticeLineProps {
  testID: string;
  message: string;
  /** Grows each time the line is to be read out again. */
  said: number;
}
