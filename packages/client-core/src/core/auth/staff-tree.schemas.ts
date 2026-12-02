import { z } from 'zod';

/** The tree of the staff apps a screen is opened in: it sets the base path and what it shows. */
export const staffTreeSchema = z.enum(['admin', 'teacher', 'sales']);
export type StaffTree = z.infer<typeof staffTreeSchema>;
