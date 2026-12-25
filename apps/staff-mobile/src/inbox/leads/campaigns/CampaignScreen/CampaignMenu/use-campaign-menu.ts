import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { CampaignMenuProps } from './CampaignMenu.types';

const A = t.crm.campaigns.actions;

/** The moves the state allows; a cancel is final, so it asks once more in the sheet. */
export function useCampaignMenu(p: CampaignMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const close = () => {
    setOpen(false);
    setConfirming(false);
  };
  const then = (move: () => void) => () => {
    close();
    move();
  };
  const shown = [
    { key: 'resume', title: A.resume, shown: p.view.canResume, press: then(p.onResume) },
    { key: 'pause', title: A.pause, shown: p.view.canPause, press: then(p.onPause) },
    { key: 'cancel', title: A.cancel, shown: p.view.canCancel, press: () => setConfirming(true) },
  ].filter((r) => r.shown);
  const confirm = [{ key: 'confirm', title: A.cancel, press: then(p.onCancel) }];
  return {
    open,
    any: shown.length > 0,
    warning: confirming ? A.cancelConfirm : null,
    show: () => setOpen(true),
    close,
    rows: confirming ? confirm : shown,
  };
}
