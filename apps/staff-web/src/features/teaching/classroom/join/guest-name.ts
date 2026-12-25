// The name typed on a link's page, kept for the browser tab's session: joining after a call SDK
// that did not load takes a page reload, which would empty the field. Kept per link, so it never
// fills another link's field. Storage can throw (private window, blocked site data): it is typed
// again then.

const keyOf = (linkToken: string) => `ab.guest-name.${linkToken}`;

export function keptGuestName(linkToken: string): string {
  try {
    return sessionStorage.getItem(keyOf(linkToken)) ?? '';
  } catch {
    return '';
  }
}

export function keepGuestName({ linkToken, name }: { linkToken: string; name: string }): void {
  try {
    sessionStorage.setItem(keyOf(linkToken), name);
  } catch {
    // Joining goes on without the kept copy.
  }
}
