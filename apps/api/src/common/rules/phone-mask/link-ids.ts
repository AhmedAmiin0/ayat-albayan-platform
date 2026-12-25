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

/** Two hex numbers, the first of which may be nothing: 0x0:0x79df… */
const PLACE = /(!1s|[?&]ftid=)0x(?:0|[0-9a-f]{12,16})(?::|%3a)0x[0-9a-f]{12,16}(?![0-9a-f])/giu;

const SITE_IDS: readonly SiteId[] = [
  { site: ZOOM, id: idAfter('(?:j|s|w|wc/join|launch/jc)', String.raw`[1-9]\d{8,10}`) },
  { site: ZOOM, id: idAfter('wc', String.raw`[1-9]\d{8,10}(?=/(?:join|start))`) },
  { site: ZOOM, id: idAfter('my', String.raw`[1-9]\d{9,10}`) },
  { site: ZOOM, id: idAfter('(?:meeting|webinar)/register', String.raw`[\w-]*[a-z][\w.-]*`) },
  { site: ZOOM, id: idAfter('rec/(?:share|play)', String.raw`[\w-]*[a-z][\w.-]*`) },
  { site: ZOOM, id: /([?&]pwd=)(?:[\w-]*[a-z][\w.-]*|\d+\.\d)(?=[&#]|$)/iu },
  { site: TEAMS, id: idAfter('meet', String.raw`[1-9]\d{12,13}`) },
  { site: TEAMS, id: idAfter('meet', String.raw`[1-9]\d{11}(?=\?p=[\w-]*[a-z])`) },
  { site: DOCS, id: /([?#&]gid=)\d{1,10}(?=[&#]|$)/giu },
  { site: MAPS, id: /([@=/])-?\d{1,2}\.\d{3,},-?\d{1,3}\.\d{3,}/gu },
  { site: MAPS, id: /(!3d)-?\d{1,2}\.\d{3,}!4d-?\d{1,3}\.\d{3,}/gu },
  { site: MAPS, id: PLACE },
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
