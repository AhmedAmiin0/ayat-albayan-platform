import { createFileRoute } from '@tanstack/react-router';
import { LeaveListPage } from '@/features/teaching/schedule';

/** /admin/leave-lessons: the leaves whose lessons still need a decision. */
export const Route = createFileRoute('/admin/leave-lessons/')({ component: LeaveListPage });
