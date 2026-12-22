import type { ReactNode } from 'react';

// Tests only, and free of the kit: a router mock's factory imports it while the kit still waits
// for that mock.

/** `@tanstack/react-router` Link as a plain anchor: params filled in, the search appended. */
export function FakeLink(props: {
  to: string;
  search?: object;
  params?: Record<string, string>;
  children: ReactNode;
}) {
  const filled = Object.entries(props.params ?? {}).reduce(
    (path, [name, value]) => path.replace(`$${name}`, value),
    props.to,
  );
  const pairs = Object.entries(props.search ?? {}).map(([k, v]) => `${k}=${String(v)}`);
  return (
    <a href={pairs.length === 0 ? filled : `${filled}?${pairs.join('&')}`}>{props.children}</a>
  );
}
