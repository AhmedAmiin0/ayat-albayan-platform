// The name a guest typed, kept for the browser tab's session: joining after a call SDK that did
// not load takes a page reload, which would empty the field. Storage can throw (private window,
// blocked site data): the guest types it again then.

const KEY = 'ab.guest-name';

export function keptGuestName(): string {
  try {
    return sessionStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function keepGuestName(name: string): void {
  try {
    sessionStorage.setItem(KEY, name);
  } catch {
    // Joining goes on without the kept copy.
  }
}
