import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { threadKeySchema } from '../../../thread-ref';
import { crmInboxListQuerySchema, crmInboxPageSchema } from './inbox-list.schemas';
import {
  crmInboxNoteAddSchema,
  crmInboxNoteSchema,
  crmInboxNotesSchema,
} from './inbox-notes.schemas';
import {
  crmInboxAssignSchema,
  crmInboxAvailabilitySchema,
  crmInboxConversationParamsSchema as params,
  crmInboxConversationSchema,
  crmInboxPreviewQuerySchema as preview,
  crmInboxStateSchema as state,
  crmInboxStatusChangeSchema,
} from './inbox-state.schemas';
import { crmInboxTeamSchema } from './inbox-team.schemas';

// docs/77-crm-inbox-plan Task 4: every route sits behind the inbox section (404 while off).
const ONE = '/crm/inbox/conversations/:id';
const tags = ['inbox'] as const;
const reader = { permissions: ['inbox.read'], tags } as const;
const noter = { permissions: ['inbox.notes'], tags } as const;

/** The reads; `?as=` previews another role's view (inbox.preview_as) and writes nothing. */
export const crmInboxReadRoutes = {
  /** 200; one tab of the viewer's visible chats. */
  list: defineRoute({
    method: 'GET',
    path: '/crm/inbox/conversations',
    query: crmInboxListQuerySchema,
    response: crmInboxPageSchema,
    ...reader,
  }),
  /** 200; the admin's team strip. */
  team: defineRoute({
    method: 'GET',
    path: '/crm/inbox/team',
    response: crmInboxTeamSchema,
    permissions: ['inbox.assign'],
    tags,
  }),
  /** 200; the conversation of a chat known by its thread key only (a search, a push, a link). */
  conversation: defineRoute({
    method: 'GET',
    path: '/threads/:phone/conversation',
    params: z.object({ phone: threadKeySchema }),
    response: crmInboxConversationSchema,
    ...reader,
  }),
  /** 200; who has the chat, its status and who else has it open. */
  state: defineRoute({
    method: 'GET',
    path: ONE,
    params,
    query: preview,
    response: state,
    ...reader,
  }),
  notes: defineRoute({
    method: 'GET',
    path: `${ONE}/notes`,
    params,
    query: preview,
    response: crmInboxNotesSchema,
    ...noter,
  }),
};

/** The writes; each answers the new state, and emits its domain event through the outbox. */
export const crmInboxWriteRoutes = {
  /** 200; 409 conversation_already_assigned when someone else took it first. */
  claim: defineRoute({
    method: 'POST',
    path: `${ONE}/claim`,
    params,
    response: state,
    permissions: ['inbox.claim'],
    tags,
  }),
  assign: defineRoute({
    method: 'POST',
    path: `${ONE}/assign`,
    params,
    body: crmInboxAssignSchema,
    response: state,
    permissions: ['inbox.assign'],
    tags,
  }),
  /** 200; 409 status_change_refused (nextStatus refused it). */
  status: defineRoute({
    method: 'POST',
    path: `${ONE}/status`,
    params,
    body: crmInboxStatusChangeSchema,
    response: state,
    permissions: ['inbox.close'],
    tags,
  }),
  /** 201; one bell row per mentioned person, no push. */
  addNote: defineRoute({
    method: 'POST',
    path: `${ONE}/notes`,
    params,
    body: crmInboxNoteAddSchema,
    response: crmInboxNoteSchema,
    ...noter,
  }),
  /** 204; the viewer's own unread count of the chat drops to 0. */
  read: defineRoute({ method: 'POST', path: `${ONE}/read`, params, response: 'empty', ...reader }),
  /** 204; the others see that this person has the chat open. */
  viewing: defineRoute({
    method: 'POST',
    path: `${ONE}/viewing`,
    params,
    response: 'empty',
    ...reader,
  }),
  availability: defineRoute({
    method: 'PUT',
    path: '/crm/inbox/availability',
    body: crmInboxAvailabilitySchema,
    response: crmInboxAvailabilitySchema,
    permissions: ['inbox.claim', 'inbox.assign'],
    tags,
  }),
};
