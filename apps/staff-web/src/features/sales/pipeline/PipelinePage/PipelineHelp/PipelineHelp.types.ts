export interface PipelineHelpProps {
  canMove: boolean;
  /** Custom pipelines: only the note that a deal's move leaves the lead's status alone. */
  custom?: boolean;
  /** settings.write on lead statuses: also where the stage source is changed. */
  settingsNote?: boolean;
}
