// Test fixtures shared by the web and mobile tests. Exposed only as the `@ab/shared/testing`
// subpath, never from the runtime `@ab/shared` entry, so no app bundle pulls them in.
export * from './assistants';
export * from './earnings';
export * from './reports';
export * from './golden-sweep';
export * from './teachers';
export * from './course-pause';
export * from './students';
export * from './messaging';
export * from './sales';
export * from './lesson-books';
export * from './weekly-slots.builder';
export * from './board-stroke.builder';
export * from './staff';
export * from './route-lines';
