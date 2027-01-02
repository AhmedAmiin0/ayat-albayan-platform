export interface SendLinesProps {
  /** Whose report was received and who is left; '' before a send. */
  notice: string;
  /** Whose send was refused. */
  failed: string | null;
}
