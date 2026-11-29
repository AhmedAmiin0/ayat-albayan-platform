/** A card link can pay a package only while nothing is paid and it is still unpaid. */
export const payByCardOffered = (p: { status: string; paid: number }): boolean =>
  p.status === 'unpaid' && p.paid === 0;
