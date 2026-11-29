import { createFileRoute } from '@tanstack/react-router';
import { AdminSessions } from '@/features/teaching/classroom';

export const Route = createFileRoute('/admin/(ops)/classrooms')({ component: AdminSessions });
