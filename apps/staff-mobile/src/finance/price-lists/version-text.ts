import { dateText, type DateTextOptions } from '@ab/time';
import { t } from '@ab/mobile-kit';

const w = t.mobilePriceLists;

export const versionTitle = (n: number): string => w.versionN.replace('{n}', String(n));

/** The publish instant as a day in the viewer's zone (the server's UTC `published_at`). */
export const publishedText = (at: string, opts: DateTextOptions): string =>
  w.publishedOn.replace('{date}', dateText(new Date(at), opts, { dateStyle: 'medium' }));
