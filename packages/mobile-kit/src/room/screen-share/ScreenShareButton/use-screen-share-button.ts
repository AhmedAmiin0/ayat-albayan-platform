import { useState } from 'react';
import { t } from '../../../lib/i18n/i18n';
import type { ButtonVariant } from '../../../ui';
import { HandIcon, ScreenIcon } from '../../live/room-icons';
import type { ShareOffer } from '../model/share.types';
import type { ScreenShareButtonProps } from './ScreenShareButton.types';

const P = t.classroom.phoneShare;

type Offer = NonNullable<ShareOffer>;

interface Look {
  label: string;
  variant: ButtonVariant;
  /** A request, rather than the share itself. */
  asks: boolean;
}

const LOOK: Readonly<Record<Offer, Look>> = {
  share: { label: P.share, variant: 'secondary', asks: false },
  stop: { label: P.stop, variant: 'primary', asks: false },
  request: { label: P.request, variant: 'secondary', asks: true },
  pending: { label: P.pending, variant: 'secondary', asks: true },
};

export function useScreenShareButton({ own }: ScreenShareButtonProps) {
  const [asking, setAsking] = useState(false);
  const offer = own.offer;
  const press: Readonly<Record<Offer, () => void>> = {
    share: () => setAsking(true),
    stop: own.stop,
    request: own.request,
    pending: () => undefined,
  };
  const look = offer ? LOOK[offer] : null;
  return {
    look,
    Icon: look?.asks ? HandIcon : ScreenIcon,
    family: own.family,
    notice: own.notice,
    failed: own.failed,
    dismiss: own.dismiss,
    sharing: offer === 'stop',
    waiting: offer === 'pending',
    press: offer ? press[offer] : () => undefined,
    asking,
    close: () => setAsking(false),
    start: () => {
      setAsking(false);
      own.start();
    },
  };
}
