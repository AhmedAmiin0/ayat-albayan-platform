// A profile link pasted instead of a handle (docs/77-crm-contacts-review 2.8): its first path
// segment is the handle, a numeric profile is its id, and a page that names no person gives ''.
const PROFILE_LINK = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram|facebook|fb)\.com(?:\/(.*))?$/i;
const PROFILE_ID = /^profile\.php\?(?:[^#]*&)?id=([0-9]+)(?:[&#].*)?$/i;
const NO_PERSON = new Set([
  'people',
  'share',
  'groups',
  'pages',
  'p',
  'reel',
  'reels',
  'stories',
  'profile.php',
]);

const firstSegment = (path: string): string => {
  const first = (path.split(/[/?#]/, 1)[0] ?? '').replace(/^@+/, '');
  return NO_PERSON.has(first.toLowerCase()) ? '' : first;
};

/** The handle a profile link names, '' for a link to no person; any other text as it is. */
export function bareHandle(text: string): string {
  const link = PROFILE_LINK.exec(text);
  if (link === null) return text;
  const path = link[1] ?? '';
  return PROFILE_ID.exec(path)?.[1] ?? firstSegment(path);
}
