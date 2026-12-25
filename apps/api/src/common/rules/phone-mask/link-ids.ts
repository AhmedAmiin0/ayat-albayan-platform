import { isFileDay } from './calendar-day';

// The long ids of a link that are no phone. Masking one breaks the link, so the ids of the sites
// families and teachers share are spared where that site writes them, and only in their own shape:
// a number of a phone's length anywhere else in the same link is still read.

interface SiteId {
  site: RegExp;
  /** Its first group is what stands before the id and stays. */
  id: RegExp;
}

const siteOf = (host: string): RegExp =>
  new RegExp(String.raw`^https?://(?:[\w-]+\.)*${host}/`, 'iu');

const ZOOM = siteOf(String.raw`zoom\.us`);
const TEAMS = siteOf(String.raw`teams\.(?:microsoft|live)\.com`);
const DOCS = siteOf(String.raw`docs\.google\.com`);
const MAPS = siteOf(String.raw`(?:google\.[a-z.]{2,6}|maps\.apple\.com)`);

const idAfter = (path: string, id: string): RegExp =>
  new RegExp(String.raw`^(https?://[^/]+/${path}/)${id}(?=[/?#]|$)`, 'iu');

const SITE_IDS: readonly SiteId[] = [
  { site: ZOOM, id: idAfter('(?:j|s|wc/join)', String.raw`[1-9]\d{8,10}`) },
  { site: ZOOM, id: idAfter('(?:meeting|webinar)/register', String.raw`[\w-]*[a-z][\w.-]*`) },
  { site: ZOOM, id: idAfter('rec/(?:share|play)', String.raw`[\w-]*[a-z][\w.-]*`) },
  { site: ZOOM, id: /([?&]pwd=)(?:[\w-]*[a-z][\w.-]*|\d+\.\d)(?=[&#]|$)/iu },
  { site: TEAMS, id: idAfter('meet', String.raw`[1-9]\d{12,13}`) },
  { site: DOCS, id: /([?#&]gid=)\d{1,10}(?=[&#]|$)/iu },
  { site: MAPS, id: /([@=/])-?\d{1,2}\.\d{3,},-?\d{1,3}\.\d{3,}(?!\d)/u },
];

/** A link without the ids its own site gives it. */
export const withoutSiteIds = (link: string): string =>
  SITE_IDS.filter(({ site }) => site.test(link)).reduce(
    (rest, { id }) => rest.replace(id, '$1id'),
    link,
  );

const UUID = /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/giu;
/** A lesson report's address ends with one. */
const HEX_ID = /\b[0-9a-f]{32}\b/giu;
/** Longer than any phone: the id of a video or a post. */
const LONG_ID = /(?<!\d)[1-9]\d{14,19}(?!\d)/gu;
const EIGHT_DIGITS = /(?<!\d[-+._]?)\d{8}(?![-+._]?\d)/gu;

/** A read link without the ids any site may give, and without a day written in one piece. */
export const withoutIds = (link: string): string =>
  link
    .replace(UUID, 'id')
    .replace(HEX_ID, 'id')
    .replace(LONG_ID, 'id')
    .replace(EIGHT_DIGITS, (run) => (isFileDay(run) ? 'day' : run));
