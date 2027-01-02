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
  /** Keys only some callers get. */
  extra: Pick<StaffRow, 'away_today'>;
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
    manager_id: null,
    work_kind: 'employee',
    lives_abroad: false,
    started_on: '2026-01-04',
    ended_on: null,
    end_kind: null,
    contracts: [],
  },
  extra: {},
};

interface StaffMemberBuilder {
  named: (id: string, name: string) => StaffMemberBuilder;
  /** Neither a teacher nor a login: the row holds the name itself. */
  unlinked: (jobTitle: string) => StaffMemberBuilder;
  in: (department: DepartmentRef) => StaffMemberBuilder;
  /** With a manager of their own. */
  under: (manager: StaffPerson) => StaffMemberBuilder;
  /** Without one, so the leader of the department counts. */
  ledBy: (leader: StaffPerson) => StaffMemberBuilder;
  contracts: (...contracts: StaffContract[]) => StaffMemberBuilder;
  papers: (chip: PapersChip) => StaffMemberBuilder;
  /** As a caller with staff.papers and without staff.read gets it. */
  papersOnly: () => StaffMemberBuilder;
  abroad: (abroad: boolean | null) => StaffMemberBuilder;
  awayToday: (away: boolean) => StaffMemberBuilder;
  left: (day: string) => StaffMemberBuilder;
  file: () => StaffFile;
  row: () => StaffRow;
}

const withoutContracts = ({ contracts: _, ...file }: StaffFile): StaffFile => file;

const contractOf = ({ contracts }: StaffFile): Pick<StaffRow, 'contract'> => {
  if (contracts === undefined) return {};
  const [current] = contracts;
  return { contract: current ? { kind: current.kind, paid_by: current.paid_by } : null };
};

function rowOf({ file, extra }: Member): StaffRow {
  const { id, name, avatar_url, role, job_title, department, manager, work_kind, papers } = file;
  return {
    ...{ id, name, avatar_url, role, job_title, department, manager, work_kind },
    ...contractOf(file),
    ended_on: file.ended_on,
    ...(papers ? { papers } : {}),
    ...extra,
  };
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
    under: ({ id, name, avatar_url }) =>
      step({ manager: { id, name, avatar_url }, manager_id: id }),
    ledBy: ({ id, name, avatar_url }) =>
      step({ manager: { id, name, avatar_url }, manager_id: null }),
    contracts: (...contracts) => step({ contracts }),
    papers: (papers) => step({ papers }),
    papersOnly: () => aStaffMember({ ...member, file: withoutContracts(member.file) }),
    abroad: (lives_abroad) => step({ lives_abroad }),
    awayToday: (away_today) => aStaffMember({ ...member, extra: { away_today } }),
    left: (ended_on) => step({ ended_on, end_kind: 'resigned' }),
    file: () => member.file,
    row: () => rowOf(member),
  };
}
