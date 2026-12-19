// Kept free of imports: startApp loads it on every page, and the room trace code (schedule
// schemas, the API client) must stay in the lazily loaded room chunk.
let on = false;

/** startApp: the running app sends room trace lines to the API; tests and stories never call it. */
export function enableRoomEvents(): void {
  on = true;
}

export const roomEventsOn = (): boolean => on;
