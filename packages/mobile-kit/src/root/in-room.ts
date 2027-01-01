/** A lesson's or a meeting's room and the room's chat, which no cover ever hides. */
export const inRoom = (path: string): boolean => /^\/(room|room-chat|meeting)\//.test(path);
