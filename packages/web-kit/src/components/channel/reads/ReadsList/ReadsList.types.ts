import type { ChannelSenderLabel } from '@ab/shared';

export interface Person {
  name: string;
  role: ChannelSenderLabel;
  /** When she read it, on the viewer's clock ('' = not yet). */
  when: string;
}

export interface Props {
  title: string;
  read: boolean;
  people: readonly Person[];
}
