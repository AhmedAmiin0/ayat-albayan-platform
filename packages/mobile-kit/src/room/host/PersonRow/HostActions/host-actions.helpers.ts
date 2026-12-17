/** A host action's spoken name: its line with the person's name in it. */
export const actionOf = (line: string, name: string) => line.replace('{name}', name);
