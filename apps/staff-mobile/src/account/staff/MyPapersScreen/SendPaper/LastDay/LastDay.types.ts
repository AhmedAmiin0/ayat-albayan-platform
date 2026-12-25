export interface LastDayProps {
  /** YYYY-MM-DD, or '' while the paper has none. */
  day: string;
  /** A paper that ended already is not sent. */
  today: string;
  onChange: (day: string) => void;
  /** The paper is on its way with the day it left with. */
  fixed: boolean;
}
