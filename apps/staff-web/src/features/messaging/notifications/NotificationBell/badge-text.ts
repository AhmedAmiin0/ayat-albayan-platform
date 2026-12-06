/** "99+" past 99: the disc stays small; the exact count is in the button's name. */
export const badgeText = (n: number): string => (n > 99 ? '99+' : String(n));
