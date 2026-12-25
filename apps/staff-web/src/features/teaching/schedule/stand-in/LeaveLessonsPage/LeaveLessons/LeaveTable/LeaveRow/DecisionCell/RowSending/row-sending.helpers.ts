import { t } from '@ab/web-kit';

const W = t.hr.standIn.web;

export const SENDING_LOOK = {
  saving: { icon: 'clock', text: W.rowSaving },
  saved: { icon: 'check', text: W.rowSaved },
} as const;
