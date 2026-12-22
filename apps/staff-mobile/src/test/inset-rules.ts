import type { screen } from '@testing-library/react-native';

type Host = ReturnType<typeof screen.getByTestId>;

// The host tree only: a row is a view with content, the kit's Rule an empty hairline view.
const isRule = (node: Host | string): boolean =>
  typeof node !== 'string' && node.children.length === 0;

/** The dividers an InsetGroup drew between its rows. */
export const rulesIn = (group: Host): number => group.children.filter(isRule).length;

/** The rows of an InsetGroup. */
export const rowsIn = (group: Host): number => group.children.length - rulesIn(group);
