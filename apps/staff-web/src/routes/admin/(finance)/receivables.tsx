import { createFileRoute } from '@tanstack/react-router';
import { ReceivablesPage } from '@/features/finance/finance';

export const Route = createFileRoute('/admin/(finance)/receivables')({
  component: ReceivablesPage,
});
