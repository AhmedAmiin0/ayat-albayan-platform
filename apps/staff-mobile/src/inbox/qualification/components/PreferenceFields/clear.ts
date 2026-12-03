import { t, type FilterPill } from '@ab/mobile-kit';

/** «—» first in every single choice: picking it clears the field (sent as null). */
export const CLEAR: FilterPill<''> = { value: '', label: t.common.unset };
