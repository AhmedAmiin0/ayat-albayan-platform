import type { CrmInboxPerson, CrmInboxTeamPerson } from '../../../messaging';

const BASE: CrmInboxTeamPerson = {
  id: 'a1000000-0000-4000-8000-000000000001',
  name: 'سلمى',
  open_count: 0,
  online: true,
  available: true,
};

interface TeamPersonBuilder {
  as: (person: CrmInboxPerson) => TeamPersonBuilder;
  withOpen: (count: number) => TeamPersonBuilder;
  offline: () => TeamPersonBuilder;
  unavailable: () => TeamPersonBuilder;
  build: () => CrmInboxTeamPerson;
}

/** One person of the team strip: `aTeamPerson().withOpen(3).offline().build()`. */
export function aTeamPerson(person: CrmInboxTeamPerson = BASE): TeamPersonBuilder {
  return {
    as: ({ id, name }) => aTeamPerson({ ...person, id, name }),
    withOpen: (count) => aTeamPerson({ ...person, open_count: count }),
    offline: () => aTeamPerson({ ...person, online: false }),
    unavailable: () => aTeamPerson({ ...person, available: false }),
    build: () => person,
  };
}
