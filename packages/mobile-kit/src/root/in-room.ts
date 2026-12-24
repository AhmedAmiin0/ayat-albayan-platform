/** The lesson room, its chat and a running meeting, which no cover ever hides. */
export const inRoom = (path: string): boolean => /^\/(room(-chat)?|meeting)\//.test(path);
