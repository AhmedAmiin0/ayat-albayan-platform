import { usePermissions } from '@/features/people/auth';

export const useCsvButton = () => ({ canExport: usePermissions().can('exports.read') });
