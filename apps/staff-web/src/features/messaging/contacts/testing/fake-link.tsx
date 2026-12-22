import type { ReactNode } from 'react';

// Tests only, and free of the kit: a router mock's factory imports it while the kit still waits
// for that mock.

const isBlank = (v: unknown): boolean =>
  v === undefined || (typeof v === 'object' && v !== null && Object.keys(v).length === 0);

/** `@tanstack/react-router` Link as a plain anchor: params filled in, the search appended. */
export function FakeLink(props: {
  to: string;
  search?: object;
  params?: Record<string, string>;
  className?: string;
  children: ReactNode;
}) {
  const filled = Object.entries(props.params ?? {}).reduce(
    (path, [name, value]) => path.replace(`$${name}`, value),
    props.to,
  );
  const pairs = Object.entries(props.search ?? {})
    .filter(([, v]) => !isBlank(v))
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
  return (
    <a
      href={pairs.length === 0 ? filled : `${filled}?${pairs.join('&')}`}
      className={props.className}
    >
      {props.children}
    </a>
  );
}
