import {
  VIDEO_URL_MAX_CHARS,
  YOUTUBE_ID,
  videoSource,
  type VideoSource,
} from './video-messages.schemas';

const SHAPE = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i;
const YOUTUBE_HOSTS: ReadonlySet<string> = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);
const SHORT_HOSTS: ReadonlySet<string> = new Set(['youtu.be', 'www.youtu.be']);
const BARE_YOUTUBE = /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i;
const PATH_ID = /^\/(?:shorts|embed|live|v)\/([^/]+)\/?$/;
const QUERY_ID = /[?&]v=([^&]*)/;

interface Parts {
  host: string;
  path: string;
  query: string;
}

const isHttps = (m: RegExpExecArray): boolean => m[1]?.toLowerCase() === 'https';

const partsOf = (url: string): Parts | null => {
  const m = SHAPE.exec(url);
  if (!m || !isHttps(m)) return null;
  return { host: (m[2] ?? '').toLowerCase(), path: m[3] ?? '', query: m[4] ?? '' };
};

/** A link pasted without its scheme works for YouTube only («youtu.be/…»). */
const withScheme = (text: string): string => (BARE_YOUTUBE.test(text) ? `https://${text}` : text);

const asId = (candidate: string | undefined): VideoSource | null =>
  candidate !== undefined && YOUTUBE_ID.test(candidate) ? { k: 'yt', id: candidate } : null;

const shortId = (parts: Parts): VideoSource | null => asId(/^\/([^/]+)\/?$/.exec(parts.path)?.[1]);

const longId = (parts: Parts): VideoSource | null =>
  parts.path === '/watch'
    ? asId(QUERY_ID.exec(parts.query)?.[1])
    : asId(PATH_ID.exec(parts.path)?.[1]);

const youtubeOf = (parts: Parts): VideoSource | null | undefined => {
  if (SHORT_HOSTS.has(parts.host)) return shortId(parts);
  return YOUTUBE_HOSTS.has(parts.host) ? longId(parts) : undefined;
};

const direct = (url: string): VideoSource | null => {
  const parsed = videoSource.safeParse({ k: 'url', u: url });
  return parsed.success ? parsed.data : null;
};

/**
 * A pasted link → what the room may play (docs/78 Part 2): a YouTube video id, or any other
 * https link as a direct video. Anything else (http, javascript:, data:, credentials, spaces,
 * over 500 characters) is null: «This link is not supported».
 */
export function parseVideoLink(text: string): VideoSource | null {
  const url = withScheme(text.trim());
  const parts = url.length <= VIDEO_URL_MAX_CHARS ? partsOf(url) : null;
  if (!parts) return null;
  const youtube = youtubeOf(parts);
  return youtube === undefined ? direct(url) : youtube;
}

const HOST = /^https:\/\/([^/?#]+)/;

/** The site a direct link plays from, as a preview names it. */
export function hostOf(url: string): string {
  return HOST.exec(url)?.[1] ?? url;
}

/** The only iframe src the room builds: the privacy-enhanced embed with the player API. */
export function youtubeEmbedUrl(id: string): string {
  if (!YOUTUBE_ID.test(id)) throw new Error('not a YouTube id');
  return `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&playsinline=1`;
}
