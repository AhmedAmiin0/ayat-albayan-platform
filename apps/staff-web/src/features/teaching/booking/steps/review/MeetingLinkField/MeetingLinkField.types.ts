export interface MeetingLinkFieldProps {
  value: string;
  /** What the link is for here: the course's lessons or the one trial. */
  hint: string;
  onChange: (link: string) => void;
}
