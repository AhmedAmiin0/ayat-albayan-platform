import type { Person, ShareGrants } from '../../screen-share.types';

export interface AskRowProps {
  person: Person;
  grants: Pick<ShareGrants, 'allow' | 'notNow'>;
}
