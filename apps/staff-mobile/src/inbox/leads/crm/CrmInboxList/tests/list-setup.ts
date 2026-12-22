import type { screen } from '@testing-library/react-native';

// Shared by this folder's tests: their api and router mocks are hoisted in each file.
export const listPaths = (paths: string[]) =>
  paths.filter((p) => p.startsWith('/crm/inbox/conversations?'));

/** The query of a list request as an object. */
export const queryOf = (path: string): Record<string, string> =>
  Object.fromEntries(new URLSearchParams(path.split('?')[1] ?? ''));

type Node = ReturnType<typeof screen.getByTestId>;

/** An element and all below it, in screen order. */
export const flat = (node: Node): Node[] => [
  node,
  ...node.children.flatMap((child) => (typeof child === 'string' ? [] : flat(child))),
];
