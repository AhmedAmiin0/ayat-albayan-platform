import { conversationChannelSchema, type ConversationChannel } from '@ab/catalog';
import {
  CRM_SECTIONS,
  crmSectionOn,
  crmSectionSchema,
  type CrmSection,
  type CrmSwitches,
} from '@ab/settings';
import { z } from 'zod';
import type { CrmSectionsView } from './crm-sections.schemas';

/** The channel account a section needs before it may be turned on; null = none. */
export const CRM_SECTION_CHANNEL = z
  .record(crmSectionSchema, conversationChannelSchema.nullable())
  .readonly()
  .decode({
    inbox: null,
    contacts: null,
    pipeline: null,
    broadcasts: null,
    automations: null,
    ai: null,
    dashboard: null,
    instagram: 'instagram',
    messenger: 'messenger',
    api: null,
  });

/** Locked = it needs a channel account and no enabled one of that channel exists (docs/77 §7). */
export function crmSectionLocked(
  section: CrmSection,
  connected: readonly ConversationChannel[],
): boolean {
  const channel = CRM_SECTION_CHANNEL[section];
  return channel !== null && !connected.includes(channel);
}

export const crmSectionsView = (
  values: CrmSwitches,
  connected: readonly ConversationChannel[],
): CrmSectionsView => ({
  sections: CRM_SECTIONS.map((section) => ({
    section,
    on: crmSectionOn(values, section),
    locked: crmSectionLocked(section, connected),
  })),
});

/** The summary banner's numbers. */
export const crmSectionsOn = (view: CrmSectionsView): { on: number; total: number } => ({
  on: view.sections.filter((s) => s.on).length,
  total: view.sections.length,
});
