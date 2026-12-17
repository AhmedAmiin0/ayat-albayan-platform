import type { MenuOffers } from '@ab/client-core';
import type { MenuPick } from '@ab/web-kit/components/channel/edit/use-bubble-editing';

export interface Props {
  offers: MenuOffers;
  /** Mine sits at the inline end: the menu opens toward the middle. */
  mine: boolean;
  onPick: (what: MenuPick) => void;
}
