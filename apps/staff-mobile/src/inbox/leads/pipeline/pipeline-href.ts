import { formatPhone } from '@ab/core';
import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { Href } from 'expo-router';
import { z } from 'zod';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';

const actionSchema = z.enum(['book_trial', 'subscribe']);
const modeSchema = z.enum(['subscribe', 'register']).nullable();

/** The booking screen's mode for the admin's wizard: a subscription, none for a trial. */
const WIZARD_MODE = z
  .record(actionSchema, modeSchema)
  .readonly()
  .decode({ book_trial: null, subscribe: 'subscribe' });

function bookHref(card: PipelineCard, move: PipelineMove, phone: string): Href {
  const action = move.reason === 'subscribe' ? 'subscribe' : 'book_trial';
  const mode = move.opens === 'register' ? 'register' : WIZARD_MODE[action];
  const params = {
    leadId: card.lead_id,
    phone,
    name: card.name ?? formatPhone(phone),
    ...(mode === null ? {} : { mode }),
  };
  return { pathname: '/inbox/book', params };
}

/**
 * Where an action of the server's answer opens (docs/77 «Where the actions go»): the chat for a
 * family, else the booking screen of this tree, always with the lead, its number and a name,
 * since the card's lead is not in the cached list. Null without a number (no inbox.read).
 */
export function actionHref(input: {
  base: TreeBase;
  card: PipelineCard;
  move: PipelineMove;
}): Href | null {
  const { base, card, move } = input;
  if (card.phone === null || move.opens === null) return null;
  const href = move.opens === 'chat' ? threadHref(card.phone) : bookHref(card, move, card.phone);
  return inTree(base, href);
}
