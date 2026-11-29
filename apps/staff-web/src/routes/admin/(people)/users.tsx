import { createFileRoute } from '@tanstack/react-router';
import { UsersPage } from '@/features/people/users';

/** Needs users.read; the /admin layout checks it before loading. */
export const Route = createFileRoute('/admin/(people)/users')({ component: UsersPage });
