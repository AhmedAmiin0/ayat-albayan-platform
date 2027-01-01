import type { QueryKey } from '@tanstack/react-query';
import type { Call } from '../../../core/http';

export interface PlacedStudentsInput {
  call: Call;
  /** The app's key of every lesson read: a write refreshes this one with them. */
  lessonsKey: QueryKey;
  lesson: { id: string };
}
