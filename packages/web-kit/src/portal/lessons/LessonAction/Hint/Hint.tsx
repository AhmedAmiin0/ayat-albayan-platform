import type { Props } from './Hint.types';

export function Hint({ text }: Props) {
  return <p className="text-sm text-ink-2">{text}</p>;
}
