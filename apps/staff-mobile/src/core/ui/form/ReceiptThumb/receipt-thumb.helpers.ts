import { t } from '@ab/mobile-kit';

export const BOX = { small: { width: 48, height: 64 }, large: { width: 120, height: 160 } };

export const pdfLabel = (name: string): string =>
  t.payments.mobile.pdfPicked.replace('{name}', name);
