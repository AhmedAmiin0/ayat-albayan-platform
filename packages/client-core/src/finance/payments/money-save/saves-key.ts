/** Every save of money, whatever its target. */
export const MONEY_SAVES = ['money-save'];

export const savesKey = (target: string): string[] => [...MONEY_SAVES, target];
