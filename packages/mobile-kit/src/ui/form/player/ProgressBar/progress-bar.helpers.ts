export const ACTIONS = [{ name: 'increment' }, { name: 'decrement' }] as const;

/** The bar keeps every touch it gets, so a drag goes on seeking. */
export const claimTouch = () => true;
