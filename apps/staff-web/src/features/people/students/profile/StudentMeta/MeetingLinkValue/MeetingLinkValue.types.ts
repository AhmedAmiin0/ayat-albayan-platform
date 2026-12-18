export interface MeetingLinkValueProps {
  /** The fixed link the family gets; the API sends none for a classroom teacher. */
  link: string | null;
  /** The teacher holds lessons in our classroom: a new link per lesson instead. */
  classroom: boolean;
}
