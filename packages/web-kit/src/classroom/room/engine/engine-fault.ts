/** `reasonName` of a join whose call SDK never arrived. */
export const ENGINE_LOAD = 'EngineLoad';

/** `reasonName` as livekit's ConnectionError carries it: the trace line keeps it. */
export const refused = (reasonName: string, cause?: unknown): Error =>
  Object.assign(new Error(reasonName, { cause }), { reasonName });
