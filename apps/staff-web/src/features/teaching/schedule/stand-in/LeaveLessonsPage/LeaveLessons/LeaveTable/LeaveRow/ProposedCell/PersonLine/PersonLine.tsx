import { Avatar } from '@ab/web-kit';
import type { PersonLineProps } from './PersonLine.types';

export function PersonLine({ id, name, photo, note }: PersonLineProps) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} id={id} src={photo ?? null} decorative />
      <p className="grid min-w-0 gap-0.5">
        <span className="font-semibold">{name}</span>{' '}
        <span className="text-xs text-ink-2">{note}</span>
      </p>
    </div>
  );
}
