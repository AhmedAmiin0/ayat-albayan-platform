/** Where the old CRM kept a chat's files: its own storage's public chat-media bucket. */
export const CRM_MEDIA_PREFIX = '/storage/v1/object/public/chat-media/';

/** The columns that tell an imported CRM file (a messages row, or a v_threads last message). */
interface CrmHistoryShape {
  direction: string | null;
  media_mime: string | null;
  body: string | null;
}

/** No space or backslash, and no encoded dot, slash or backslash. */
const UNSAFE = /[\s\\]|%2e|%2f|%5c/i;

const parsed = (text: string): URL | null => {
  try {
    return new URL(text);
  } catch {
    return null;
  }
};

/** No userinfo, port, query or fragment. */
const bare = (url: URL): boolean =>
  !(url.username || url.password || url.port || url.search || url.hash);

/** A file under CRM_MEDIA_PREFIX (not the prefix itself, not a folder). */
const underPrefix = (path: string): boolean => {
  const rest = path.slice(CRM_MEDIA_PREFIX.length);
  return path.startsWith(CRM_MEDIA_PREFIX) && rest !== '' && !rest.endsWith('/');
};

/** Canonical (the text is the URL's own href), bare, and a file under the prefix. */
const isFileLink = (url: URL, text: string): boolean =>
  url.href === text && bare(url) && underPrefix(url.pathname);

/**
 * The body as an old-CRM file link, or null: the whole (trimmed) body is ONE https URL in
 * canonical form (no space, userinfo, port, query or fragment; no «..» or encoded slash) under
 * CRM_MEDIA_PREFIX. Only the shape: the host is checked against the setting before any fetch.
 */
export function crmMediaUrl(body: string | null): URL | null {
  const text = (body ?? '').trim();
  const url = text.startsWith('https://') && !UNSAFE.test(text) ? parsed(text) : null;
  return url !== null && isFileLink(url, text) ? url : null;
}

/** A family's file imported from the old CRM: inbound, a mime, and a body that is only its link. */
export const looksCrmHistory = (row: CrmHistoryShape): boolean =>
  row.direction === 'inbound' && !!row.media_mime && crmMediaUrl(row.body) !== null;

/** The text a chat list shows for a message: an old-CRM file's body is only its link, so none. */
export const shownBody = (row: CrmHistoryShape): string | null =>
  looksCrmHistory(row) ? null : row.body;
