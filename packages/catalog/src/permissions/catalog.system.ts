const TAS = ['teacher', 'assistant', 'sales'] as const;

export const SYSTEM_ROWS = [
  { key: 'settings.read', area: 'system', grants: [] },
  { key: 'settings.write', area: 'system', grants: [] },
  // docs/23 §3 phase 3: admin only (migration 20261023000620); reading needs settings.read.
  { key: 'numbers.manage', area: 'system', grants: [] },
  // docs/23 §3 phase 4: granted to settings.write roles (migration 20261024000632).
  { key: 'notifications.manage', area: 'system', grants: [] },
  { key: 'activity.read', area: 'system', grants: [] },
  { key: 'roles.manage', area: 'system', grants: [] },
  // Read-only API access for an external tool; only an admin base role can ever hold it.
  { key: 'mcp.use', area: 'system', grants: [] },
  // The bell (R-NOT-01): every staff portal reads its own notifications and registers its devices.
  { key: 'notifications.push', area: 'system', grants: TAS },
  { key: 'translations.manage', area: 'system', grants: [] },
  { key: 'users.read', area: 'system', grants: [] },
  { key: 'users.write', area: 'system', grants: [] },
] as const;
