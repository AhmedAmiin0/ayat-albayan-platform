import { t } from '@ab/web-kit';

const NAMES: Record<string, string | undefined> = t.templates.names;

/** A registry key without an Arabic name shows as the key itself. */
export const templateName = (key: string): string => NAMES[key] ?? key;
