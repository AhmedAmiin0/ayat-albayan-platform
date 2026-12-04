import { BadRequestException } from '@nestjs/common';
import { orFilterTerm } from '@/common/db/or-filter';
import { normalizePhone, pageOf, readableName, type Page } from '@ab/core';
import { leadListItemSchema, type LeadListItem } from '@ab/shared';
import { z } from 'zod';
import { asResponse } from '@/common/http/returns';
import type { Contact, InboundContact, LeadListRow } from './leads.types';

/** The list search text with PostgREST or() syntax taken out; nothing left means no search. */
export const searchTerm = (q?: string): string | undefined => orFilterTerm(q ?? '') || undefined;
export interface PageQuery {
  page: number;
  pageSize: number;
  q?: string;
}

const { shape } = leadListItemSchema;

// The note and pauser columns are text and qualification is any jsonb: each is read as stored and
// must still fit the answer's enum or be an object, else the answer is a 500.
const storedPage = pageOf(
  leadListItemSchema.extend({
    qualification: z.unknown().pipe(shape.qualification),
    follow_up_note: z.string().nullable().pipe(shape.follow_up_note),
    follow_up_paused_by: z.string().nullable().pipe(shape.follow_up_paused_by),
  }),
);

/** A GET /leads page held to its answer schema (R-LEAD-01). */
export const toLeadListPage = (page: Page<LeadListRow>): Page<LeadListItem> =>
  asResponse(storedPage, page);

/** The phone in E.164 (rule 7), or 400 invalid_phone. */
export function e164Of(raw: string): string {
  const phone = normalizePhone(raw);
  if (!phone.ok) throw new BadRequestException({ code: 'invalid_phone', reason: phone.reason });
  return phone.e164;
}

export const contactOf = (c: InboundContact): Contact => ({
  name: readableName(c.name),
  at: c.at ?? new Date(),
});
