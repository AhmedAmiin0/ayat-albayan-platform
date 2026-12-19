import type { MessageView } from '@ab/shared';

export interface SelectManyItemProps {
  message: MessageView;
  /** The menu's pick: closes it, then runs. */
  pick: (run: () => void) => () => void;
  className: string;
}
