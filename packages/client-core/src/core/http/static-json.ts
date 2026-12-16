const jsonOf = async (res: Response): Promise<unknown> => {
  if (!res.ok) throw new Error(`static_file_${res.status}`);
  return res.json();
};

/**
 * A static file of a web host (not the API): no auth header, no API base. The caller validates
 * the JSON with its schema.
 */
export const readStaticJson = async (path: string, signal?: AbortSignal): Promise<unknown> =>
  jsonOf(await fetch(path, { signal }));
