import type { AnchorHTMLAttributes } from 'react';

// Tests only, and free of the kit: a router mock's factory imports it while the kit still waits
// for that mock.

interface FakeLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  params?: Record<string, string>;
  search?: Record<string, string>;
}

/** The router's Link as a plain anchor: its params filled in and its search appended. */
export function FakeLink({ to, params = {}, search = {}, children, ...rest }: FakeLinkProps) {
  const path = to.replaceAll(/\$(\w+)/g, (_, name: string) => params[name] ?? '');
  const query = new URLSearchParams(search).toString();
  return (
    <a {...rest} href={[path, query].filter(Boolean).join('?')}>
      {children}
    </a>
  );
}
