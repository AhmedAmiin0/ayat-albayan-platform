export interface InstantLessonDialogProps {
  onClose: () => void;
  /** The lesson was created: go into its room. */
  onStarted: (lessonId: string) => void;
}
