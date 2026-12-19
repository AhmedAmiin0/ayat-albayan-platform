/** The MCP deals in JSON only. Bound the decoded bytes even for chunked or compressed replies. */
export function boundedFetch(send = fetch) {
  return async (url, init) => {
    const response = await send(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return new Response(null, { status: response.status });
    }
    const parts = [];
    let size = 0;
    for await (const part of response.body) {
      size += part.byteLength;
      if (size > 1_048_576) throw new Error('Response too large');
      parts.push(part);
    }
    return new Response(Buffer.concat(parts));
  };
}
