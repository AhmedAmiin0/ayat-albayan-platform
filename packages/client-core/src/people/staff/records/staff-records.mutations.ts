import {
  staffContractRoutes as contracts,
  staffDepartmentRoutes as departments,
  staffEndingRoutes as ending,
  staffRoutes as files,
} from '@ab/shared';
import type { Call } from '../../../core/http';
import { staffKeys } from '../staff.keys';
import { STAFF_EVENT_KEYS } from '../staff-live';
import type { StaffRecordMutations } from './staff-records.types';

const person = STAFF_EVENT_KEYS['staff_member.changed'];
const contract = () => [staffKeys.people()];

export function staffRecordMutations(call: Call): StaffRecordMutations {
  return {
    create: { mutationFn: (body) => call({ route: files.create, body }), staleKeys: person },
    edit: {
      mutationFn: ({ id, patch }) => call({ route: files.patch, params: { id }, body: patch }),
      staleKeys: person,
    },
    remove: {
      mutationFn: (id) => call({ route: files.remove, params: { id } }),
      staleKeys: person,
    },
    importPeople: { mutationFn: (body) => call({ route: files.import, body }), staleKeys: person },
    addContract: {
      mutationFn: ({ id, body }) => call({ route: contracts.add, params: { id }, body }),
      staleKeys: contract,
    },
    editContract: {
      mutationFn: ({ patch, ...params }) => call({ route: contracts.patch, params, body: patch }),
      staleKeys: contract,
    },
    end: {
      mutationFn: ({ id, body }) => call({ route: ending.end, params: { id }, body }),
      staleKeys: person,
    },
    undoEnd: {
      mutationFn: ({ id, version }) =>
        call({ route: ending.undo, params: { id }, query: { version } }),
      staleKeys: person,
    },
    addDepartment: {
      mutationFn: (body) => call({ route: departments.create, body }),
      staleKeys: person,
    },
    editDepartment: {
      mutationFn: ({ id, patch }) =>
        call({ route: departments.patch, params: { id }, body: patch }),
      staleKeys: person,
    },
  };
}
