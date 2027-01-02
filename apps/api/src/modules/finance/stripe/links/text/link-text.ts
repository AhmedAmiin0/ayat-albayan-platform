/** A text with its {name} places filled; one without a value stays as it is. */
export const fill = (text: string, values: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (all: string, key: string) => values[key] ?? all);

/** 120 → «120», 12.5 → «12.50». */
export const money = (amount: number): string =>
  Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
