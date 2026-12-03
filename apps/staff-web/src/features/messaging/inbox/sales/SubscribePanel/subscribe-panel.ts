import type { StudentLabel } from '@ab/shared';
import { subscribeLabel } from '@/features/messaging/inbox/sales/subscription';
import type { PanelStudent } from './SubscribePanel.types';

export const pickOf = ({ id, name, code }: PanelStudent): StudentLabel => ({ id, name, code });

/** The button names its child, since a family's buttons read the same. */
export const subscribeAria = (s: PanelStudent): string =>
  `${subscribeLabel(s.subscription)} — ${s.name}`;
