import type { RouteResult } from '@ab/core';
import type {
  LeadFollowUp,
  LeadListQueryInput,
  LeadQualificationPatch,
  leadReadRoutes,
  LeadStatusBody,
  leadWriteRoutes,
  saveNumberRoutes,
} from '@ab/shared';

type Answer<K extends keyof typeof leadWriteRoutes> = Promise<
  RouteResult<(typeof leadWriteRoutes)[K]>
>;

export interface LeadStatusMove extends LeadStatusBody {
  id: string;
}

export interface LeadQualificationEdit {
  id: string;
  patch: LeadQualificationPatch;
}

export interface LeadPause extends LeadFollowUp {
  id: string;
}

export interface LeadWriteCalls {
  changeStatus: (input: LeadStatusMove) => Answer<'changeStatus'>;
  reclassify: (id: string) => Answer<'reclassify'>;
  qualification: (input: LeadQualificationEdit) => Answer<'qualification'>;
  followUp: (input: LeadPause) => Answer<'followUp'>;
}

export interface LeadReadCalls {
  list: (query: LeadListQueryInput) => Promise<RouteResult<typeof leadReadRoutes.list>>;
}

export interface SaveNumberCalls {
  /** `phone`: the chat's E.164 number, as staff name every chat. */
  save: (phone: string) => Promise<RouteResult<typeof saveNumberRoutes.save>>;
}

/** The button that saves a chat's number, as the web and the phone draw it. */
export interface SaveNumberView {
  shown: boolean;
  /** Until the API answered; reading the chat again may take far longer on a bad net. */
  saving: boolean;
  label: string;
  save: () => void;
}
