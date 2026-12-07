import { createContext } from 'react';

/** Set by a stack above the tabs (ChatStack): no tab bar under its screens, they own the bottom. */
export const FullScreenContext = createContext(false);
