import type { RegistrationMatch } from '@ab/shared';
import type { ReactNode } from 'react';
import { Ltr, t } from '@ab/web-kit';

/** The name and code are bidi islands so a Latin name never pulls the brackets. */
function slot(part: string, m: RegistrationMatch, key: number): ReactNode {
  if (part === '{name}') return <bdi key={key}>{m.name}</bdi>;
  if (part === '{code}') return <Ltr key={key}>{m.code}</Ltr>;
  return part;
}

export const confirmLine = (m: RegistrationMatch): ReactNode[] =>
  t.inbox.linkFamily.confirm.split(/(\{name\}|\{code\})/).map((part, i) => slot(part, m, i));
