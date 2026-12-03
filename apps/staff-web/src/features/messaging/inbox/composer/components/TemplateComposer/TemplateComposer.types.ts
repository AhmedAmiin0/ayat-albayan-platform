import type { TemplateView, ThreadLesson, ThreadTemplate } from '@ab/shared';
import type { SubmitEvent } from 'react';
import type {
  ParamSlot,
  ParamValues,
  PrefillContext,
} from '@/features/messaging/inbox/composer/lib/template-params';

/** The reopen dialog's list (reopenChoices) and what it does once the template went. */
export interface ReopenPick {
  list: TemplateView[];
  initial: TemplateView | null;
  /** The draft fills the free-text slot, overriding the prefill. */
  values?: ParamValues;
  /** The sent template's key. */
  onSent: (key: string) => void;
}

export interface TemplateComposerProps {
  phone: string;
  context: PrefillContext;
  /** A teacher's thread: only teacher templates, and only there. */
  teacher: boolean;
  /** Reopening the chat offers only these, `initial` picked and filled; sent with reopen: true. */
  reopen?: ReopenPick;
}

export interface TemplateFill {
  /** The reopen dialog's first pick; its carried draft fills it again when re-picked. */
  first: TemplateView | null;
  carried: ParamValues | undefined;
  context: PrefillContext;
}

export interface TemplatePickInput {
  approved: TemplateView[];
  lessons: readonly ThreadLesson[];
  fill: TemplateFill;
}

export interface TemplatePickState {
  key: string;
  tpl: TemplateView | undefined;
  lessonId: string;
  values: ParamValues;
  setValues: (values: ParamValues) => void;
  tried: boolean;
  setTried: (tried: boolean) => void;
  requestId: () => string;
  pick: (key: string) => void;
  pickLesson: (id: string) => void;
}

export interface TemplateReady {
  tpl: TemplateView | undefined;
  values: ParamValues;
  withLesson: boolean;
  lessonId: string;
}

export interface TemplateSentInput {
  phone: string;
  tpl: TemplateView;
  values: ParamValues;
  lessonId: string;
  reopen: boolean;
  clientRequestId: string;
}

export type TemplateSent = ThreadTemplate & { phone: string };

export interface TemplateSources {
  /** Nothing this role may send, in words; the composer shows only that. */
  noneText: string | null;
  approved: TemplateView[];
  /** The empty list's note once the list loaded. */
  emptyNote: string | null;
  loadFailed: boolean;
}

export interface TemplateComposerState extends TemplateSources {
  pick: TemplatePickState;
  withLesson: boolean;
  lessons: readonly ThreadLesson[];
  lessonError: string | undefined;
  missing: (ParamSlot | 'button')[];
  sendError: string | null;
  disabled: boolean;
  submitLabel: string;
  onSubmit: (e: SubmitEvent<HTMLFormElement>) => void;
}
