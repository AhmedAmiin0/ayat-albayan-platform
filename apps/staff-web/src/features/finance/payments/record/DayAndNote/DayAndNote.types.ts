interface Entered {
  /** Local day (YYYY-MM-DD); empty once it is cleared. */
  day: string;
  note: string;
}

export interface DayAndNoteProps {
  labels: Entered;
  form: Entered;
  set: (patch: Partial<Entered>) => void;
  /** The latest day that can be picked. */
  today: string;
  dayError?: string | null | undefined;
}
