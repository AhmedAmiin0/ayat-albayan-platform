export interface MeetingRefusalText {
  /** meetings.internal.refusal of ar.json / en.json. */
  words: {
    notOpen: string;
    /** «{when}»: the day and time the room opens. */
    notOpenAt: string;
    closed: string;
    forbidden: string;
  };
  /** An instant's day and time in the viewer's zone. */
  whenText: (iso: string) => string;
}
