import type { RouteBody, RouteResult, RouteSpec } from '@ab/core';
import type {
  staffContractRoutes,
  staffDepartmentRoutes,
  staffEndingRoutes,
  staffRoutes,
} from '@ab/shared';
import type { StaleWrite } from '../../../core/query';

type Files = typeof staffRoutes;
type Contracts = typeof staffContractRoutes;
type Departments = typeof staffDepartmentRoutes;
type Ending = typeof staffEndingRoutes;

type Write<I, R extends RouteSpec> = StaleWrite<I, RouteResult<R>>;

export interface StaffPatchAsk<R extends RouteSpec> {
  id: string;
  patch: RouteBody<R>;
}
export interface StaffBodyAsk<R extends RouteSpec> {
  id: string;
  body: RouteBody<R>;
}

/** The staff file's writes; a 409 `changed` means the version read is no longer the last one. */
export interface StaffRecordMutations {
  create: Write<RouteBody<Files['create']>, Files['create']>;
  edit: Write<StaffPatchAsk<Files['patch']>, Files['patch']>;
  /** Only an empty row: else 409 not_empty. */
  remove: Write<string, Files['remove']>;
  importPeople: Write<RouteBody<Files['import']>, Files['import']>;
  addContract: Write<StaffBodyAsk<Contracts['add']>, Contracts['add']>;
  editContract: Write<
    StaffPatchAsk<Contracts['patch']> & { contractId: string },
    Contracts['patch']
  >;
  end: Write<StaffBodyAsk<Ending['end']>, Ending['end']>;
  /** `version` is the one whose end was read. */
  undoEnd: Write<{ id: string; version: number }, Ending['undo']>;
  addDepartment: Write<RouteBody<Departments['create']>, Departments['create']>;
  editDepartment: Write<StaffPatchAsk<Departments['patch']>, Departments['patch']>;
}
