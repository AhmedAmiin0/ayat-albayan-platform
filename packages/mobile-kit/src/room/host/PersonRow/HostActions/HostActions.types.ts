import type { PersonRowProps } from '../PersonRow.types';

export type HostActionsProps = Omit<PersonRowProps, 'presence' | 'bookPerm' | 'board'>;
