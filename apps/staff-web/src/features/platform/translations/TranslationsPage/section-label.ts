import { t } from '@ab/web-kit';
import { z } from 'zod';

const NAMES = z.record(z.string(), z.string()).readonly().parse(t.translations.sections);

/** A bundle section's name in the viewer's language; a section with no name shows its key. */
export const sectionLabel = (section: string): string => NAMES[section] ?? section;
