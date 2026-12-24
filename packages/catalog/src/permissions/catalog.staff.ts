// The staff keys (docs/81-hr.md §4): files, papers, leave and pay of the academy's own people. No
// role gets one by default but the system admin; a leader needs none (the API reads the department).
export const STAFF_ROWS = [
  { key: 'staff.read', area: 'hr', grants: [] },
  { key: 'staff.write', area: 'hr', grants: [] },
  { key: 'staff.papers', area: 'hr', grants: [] },
  { key: 'staff.leave', area: 'hr', grants: [] },
  { key: 'staff.health', area: 'hr', grants: [] },
  { key: 'staffpay.read', area: 'hr', grants: [] },
  { key: 'staffpay.write', area: 'hr', grants: [] },
  { key: 'staffpay.approve', area: 'hr', grants: [] },
] as const;

export const STAFF_PERMISSION_KEYS = STAFF_ROWS.map((r) => r.key);
