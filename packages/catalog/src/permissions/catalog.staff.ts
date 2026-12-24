// The HR keys (docs/81 §4): no role holds one by default; the system admin holds every one.
// staff.health is the words and paper of a leave, staffpay.approve the whole account number.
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
