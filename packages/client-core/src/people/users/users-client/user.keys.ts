import { pathKey } from '../../../core/keys';

const all = pathKey('/users');

// Every user read sits under ['users'], so one invalidation after a user write reaches them all.
export const userKeys = {
  all,
  list: (view: unknown): unknown[] => [...all, 'list', view],
  roleOptions: (): unknown[] => [...all, 'role-options'],
  candidates: (kind: string, q: string): unknown[] => [...all, 'candidates', kind, q],
  detail: (id: string): unknown[] => [...all, 'detail', id],
};
