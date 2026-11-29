import { createFileRoute } from '@tanstack/react-router';
import { SalesLive } from '@/features/sales/sales';

export const Route = createFileRoute('/sales/live')({ component: SalesLive });
