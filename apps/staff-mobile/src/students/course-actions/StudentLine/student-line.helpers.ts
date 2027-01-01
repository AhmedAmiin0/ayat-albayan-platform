import type { ListedStudent } from '@ab/client-core';

export const namedWithCode = ({ name, code }: ListedStudent): string =>
  code === null ? name : `${name} · ${code}`;
