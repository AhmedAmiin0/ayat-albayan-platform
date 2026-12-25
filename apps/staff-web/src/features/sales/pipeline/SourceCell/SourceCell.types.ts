export interface SourceCellProps {
  /** The pipeline section's switch: off, the cell keeps today's fixed words and asks nothing. */
  on: boolean;
  /** settings.write: the choice; else the source in words. */
  canWrite: boolean;
  /** Today's fixed words of the cell. */
  extra: string;
}
