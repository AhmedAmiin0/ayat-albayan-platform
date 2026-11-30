/** The chosen salesperson only, else every listed one. */
export const targetIds = (chosen: string, assistants: readonly { id: string }[]): string[] =>
  chosen ? [chosen] : assistants.map((a) => a.id);
