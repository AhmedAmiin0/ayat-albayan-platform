/**
 * This device's own clock, in ms. Only the server clock's offset and UI timers read it (how long
 * a call or a hold lasts, when a delay fires); a decision reads currentServerNow() (docs/57 R16).
 */
export const deviceNowMs = (): number => Date.now();
