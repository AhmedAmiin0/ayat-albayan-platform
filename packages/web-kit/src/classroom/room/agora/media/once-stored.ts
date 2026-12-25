/**
 * Hears `track-updated`: the SDK says it just before it stores the browser's new track. Make one
 * for all remote tracks: a camera that comes back brings its old track with its listeners.
 */
export const onceStored = (changed: () => void) => (): void => queueMicrotask(changed);
