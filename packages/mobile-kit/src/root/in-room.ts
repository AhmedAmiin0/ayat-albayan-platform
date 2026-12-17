/** The lesson room and its chat, which no cover ever hides. */
export const inRoom = (path: string): boolean => /^\/room(-chat)?\//.test(path);
