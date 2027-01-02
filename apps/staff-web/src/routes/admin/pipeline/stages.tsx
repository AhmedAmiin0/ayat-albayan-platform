import { createFileRoute } from '@tanstack/react-router';
import { StagesPage } from '@/features/sales/pipeline';

/** /admin/pipeline/stages: custom pipelines and their stages (pipeline.manage). */
export const Route = createFileRoute('/admin/pipeline/stages')({
  component: StagesPage,
});
