/**
 * Every page's direction, given at each app's root. Said out loud because Android frees all pages
 * that name none as soon as one page names its own.
 */
export const UPRIGHT = { orientation: 'portrait_up' } as const;

/** The in-app room (docs/35) covers the tabs and is left only by its own buttons. */
export const ROOM_SCREEN = { presentation: 'fullScreenModal', gestureEnabled: false } as const;

/** The student's channel opened from inside the room: a sheet over it, the room still live. */
export const ROOM_CHAT_SCREEN = { presentation: 'modal' } as const;
