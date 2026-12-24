import type {
  DepartmentRef,
  PapersChip,
  StaffContract,
  StaffFile,
  StaffPerson,
  StaffRow,
} from '../../people/staff';

interface Member {
  file: StaffFile;
  away_today: boolean | null;
}

const TEACHER: Member = {
  file: {
    id: 'f4000000-0000-4000-8000-000000000001',
    name: 'هدى سمير',
    avatar_url: null,
    version: 1,
    teacher_id: 'f5000000-0000-4000-8000-000000000001',
    profile_id: null,
    phone_e164: '+966500000101',
    role: 'teacher',
    job_title: null,
    department: null,
    manager: null,
    work_kind: 'employee',
    started_on: '2026-01-04',
    ended_on: null,
    end_kind: null,
    contracts: [],
    papers: null,
  },
  away_today: null,
};

interface StaffMemberBuilder {
  named: (id: string, name: string) => StaffMemberBuilder;
  /** Neither a teacher nor a login: the row holds the name itself. */
  unlinked: (jobTitle: string) => StaffMemberBuilder;
  in: (department: DepartmentRef) => StaffMemberBuilder;
  under: (manager: StaffPerson) => StaffMemberBuilder;
  contracts: (...contracts: StaffContract[]) => StaffMemberBuilder;
  papers: (chip: PapersChip) => StaffMemberBuilder;
  awayToday: (away: boolean) => StaffMemberBuilder;
  left: (day: string) => StaffMemberBuilder;
  file: () => StaffFile;
  row: () => StaffRow;
}

function rowOf({ file, away_today }: Member): StaffRow {
  const { id, name, avatar_url, role, job_title, department, manager, work_kind, papers } = file;
  const contract_kind = file.contracts[0]?.kind ?? null;
  const person = { id, name, avatar_url, role, job_title, department, manager, work_kind };
  return { ...person, contract_kind, ended_on: file.ended_on, papers, away_today };
}

/**
 * A teacher as a caller with staff.read alone gets them, as a file or as a row of the list:
 * `aStaffMember().papers({ state: 'complete' }).row()`. The first contract is the current one.
 */
export function aStaffMember(member: Member = TEACHER): StaffMemberBuilder {
  const step = (patch: Partial<StaffFile>) =>
    aStaffMember({ ...member, file: { ...member.file, ...patch } });
  return {
    named: (id, name) => step({ id, name }),
    unlinked: (job_title) => step({ teacher_id: null, profile_id: null, role: null, job_title }),
    in: (department) => step({ department }),
    under: ({ id, name, avatar_url }) => step({ manager: { id, name, avatar_url } }),
    contracts: (...contracts) => step({ contracts }),
    papers: (papers) => step({ papers }),
    awayToday: (away_today) => aStaffMember({ ...member, away_today }),
    left: (ended_on) => step({ ended_on, end_kind: 'resigned' }),
    file: () => member.file,
    row: () => rowOf(member),
  };
}
