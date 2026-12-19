// Shared by this folder's tests: their api and router mocks are hoisted in each file.
export const listPaths = (paths: string[]) =>
  paths.filter((p) => p.startsWith('/crm/inbox/conversations?'));

/** The query of a list request as an object. */
export const queryOf = (path: string): Record<string, string> =>
  Object.fromEntries(new URLSearchParams(path.split('?')[1] ?? ''));
