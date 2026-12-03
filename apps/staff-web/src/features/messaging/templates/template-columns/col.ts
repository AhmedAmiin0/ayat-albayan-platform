import type { TemplateView } from '@ab/shared';
import { createColumnHelper } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/components/data-table/DataTable';

export const col = createColumnHelper<DataTableFeatures, TemplateView>();
