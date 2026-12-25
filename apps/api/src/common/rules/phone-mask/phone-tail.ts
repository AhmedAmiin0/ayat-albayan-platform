/** «••••67»: the last two digits only, so the page never shows whose number it is. */
export const phoneTail = (phone: string): string => `••••${phone.slice(-2)}`;
