/** "9+" past nine: the badge stays one small disc; the exact count is in the button's name. */
export const badgeText = (n: number): string => (n > 9 ? '9+' : String(n));
