export interface NoticeLineProps {
  testID: string;
  message: string;
  /** The colour of the words on this notice's ground. */
  ink: string;
  /** Grows each time the line is to be read out again, also with the same words. */
  said?: number | undefined;
}
