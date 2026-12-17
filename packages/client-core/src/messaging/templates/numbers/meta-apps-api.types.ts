import type {
  MetaAppCheck,
  MetaAppCreate,
  MetaAppSecretName,
  MetaAppUpdate,
  MetaAppView,
} from '@ab/shared';

export interface MetaAppSecretTarget {
  id: string;
  name: MetaAppSecretName;
}

export interface MetaAppsCalls {
  list: () => Promise<MetaAppView[]>;
  create: (body: MetaAppCreate) => Promise<MetaAppView>;
  update: (input: { id: string; body: MetaAppUpdate }) => Promise<MetaAppView>;
  remove: (id: string) => Promise<undefined>;
  putSecret: (input: MetaAppSecretTarget & { value: string }) => Promise<MetaAppView>;
  clearSecret: (input: MetaAppSecretTarget) => Promise<MetaAppView>;
  check: (id: string) => Promise<MetaAppCheck>;
}
