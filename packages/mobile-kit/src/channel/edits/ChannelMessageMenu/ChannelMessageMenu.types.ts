import type { ChannelMessageView } from '@ab/shared';
import type { ChannelRef } from '../../channel-api';
import type { MenuExits } from '../ChannelMenuSteps';
import type { MenuOffers } from '@ab/client-core';

export interface ChannelMessageMenuProps extends MenuExits {
  refs: ChannelRef;
  /** The long-pressed message and what it offers now; null hides the menu. */
  held: { message: ChannelMessageView; offers: MenuOffers } | null;
}
