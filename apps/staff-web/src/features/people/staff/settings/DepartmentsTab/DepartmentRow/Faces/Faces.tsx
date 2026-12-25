import { Avatar } from '@ab/web-kit';
import type { FacesProps } from './Faces.types';

/** A few of the department's people beside its number, which is what is read aloud. */
export function Faces({ people }: FacesProps) {
  if (people.length === 0) return null;
  return (
    <span aria-hidden="true" className="flex -space-x-2">
      {people.map(({ id, name, avatar_url }) => (
        <Avatar
          key={id}
          id={id}
          name={name}
          src={avatar_url}
          size="sm"
          decorative
          className="ring-2 ring-raised"
        />
      ))}
    </span>
  );
}
