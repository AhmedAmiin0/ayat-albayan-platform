// The CRM keys (docs/77 §5): they only ADD rights; inbox.read, inbox.send, inbox.media and
// inbox.lists keep their meaning and grants. The system admin holds every one. A teacher never
// sees a family's number, handle, deals or money whatever these say (fixed privacy rule).
const S = ['sales'] as const;
const TS = ['teacher', 'sales'] as const;
const ADMIN = [] as const;

export const CRM_ROWS = [
  { key: 'inbox.read_all', area: 'crm', grants: S },
  { key: 'inbox.claim', area: 'crm', grants: S },
  { key: 'inbox.assign', area: 'crm', grants: ADMIN },
  { key: 'inbox.notes', area: 'crm', grants: TS },
  { key: 'inbox.close', area: 'crm', grants: TS },
  { key: 'inbox.ai_suggest', area: 'crm', grants: TS },
  { key: 'inbox.template_after_window', area: 'crm', grants: S },
  { key: 'inbox.preview_as', area: 'crm', grants: ADMIN },
  { key: 'contacts.read', area: 'crm', grants: S },
  { key: 'contacts.edit', area: 'crm', grants: S },
  { key: 'contacts.import', area: 'crm', grants: ADMIN },
  { key: 'contacts.merge', area: 'crm', grants: ADMIN },
  { key: 'tags.manage', area: 'crm', grants: ADMIN },
  { key: 'fields.manage', area: 'crm', grants: ADMIN },
  { key: 'pipeline.read', area: 'crm', grants: S },
  { key: 'pipeline.move', area: 'crm', grants: S },
  { key: 'pipeline.manage', area: 'crm', grants: ADMIN },
  { key: 'broadcast.send', area: 'crm', grants: ADMIN },
  { key: 'automation.manage', area: 'crm', grants: ADMIN },
  { key: 'ai.manage', area: 'crm', grants: ADMIN },
  { key: 'crm.dashboard', area: 'crm', grants: ADMIN },
  { key: 'channels.manage', area: 'crm', grants: ADMIN },
  { key: 'api.manage', area: 'crm', grants: ADMIN },
] as const;

export const CRM_PERMISSION_KEYS = CRM_ROWS.map((r) => r.key);
