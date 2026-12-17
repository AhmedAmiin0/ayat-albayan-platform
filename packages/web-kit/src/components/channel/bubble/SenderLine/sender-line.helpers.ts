import type { ChannelSenderLabel } from '@ab/shared';

/** The name's colour by role (the phone's role-ink): the teacher green, the assistant amber. */
export const INK: Readonly<Record<ChannelSenderLabel, string>> = {
  teacher: 'text-lapis',
  sales: 'text-act',
  guardian: 'text-ink-2',
  student: 'text-ink-2',
  unknown: 'text-ink-2',
  system: 'text-ink-2',
};
