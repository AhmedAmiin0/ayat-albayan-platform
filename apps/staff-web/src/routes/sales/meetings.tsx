import { createFileRoute } from '@tanstack/react-router';
import { SalesMeetings } from '@/features/sales/sales';

export const Route = createFileRoute('/sales/meetings')({ component: SalesMeetings });
