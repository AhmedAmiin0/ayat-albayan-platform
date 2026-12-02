/** A dotted issue path as TanStack names the field: `items.0.name` → `items[0].name`. */
export const fieldName = (path: string): string => path.replace(/\.(\d+)(?=\.|$)/g, '[$1]');
