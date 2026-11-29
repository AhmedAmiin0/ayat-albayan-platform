import { createFileRoute } from '@tanstack/react-router';
import { parseReturnSearch, LoginPage } from '@/features/people/auth';

/** ?redirect=<same-origin path>: where to land after sign-in. */
export const Route = createFileRoute('/login')({
  validateSearch: parseReturnSearch,
  component: LoginPage,
});
