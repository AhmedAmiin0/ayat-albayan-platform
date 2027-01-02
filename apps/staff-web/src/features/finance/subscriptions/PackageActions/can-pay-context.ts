import { createContext } from 'react';

/**
 * Whether the list says what is paid by now: false while it is read again and after that failed.
 * Not a part of the column definitions: new ones would remount the cells and drop the focus.
 */
export const CanPayContext = createContext(true);
