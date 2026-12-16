import { z } from 'zod';

/** The staff links this app opens itself (docs/72 Part 6). */
const staffLinkKinds = ['teacherReport', 'teacherJoin'] as const;
export const staffLinkKind = z.enum(staffLinkKinds);
export type StaffLinkKind = z.infer<typeof staffLinkKind>;
