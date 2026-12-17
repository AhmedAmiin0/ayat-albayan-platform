export const rtlOf = (el: HTMLElement): boolean => getComputedStyle(el).direction === 'rtl';
