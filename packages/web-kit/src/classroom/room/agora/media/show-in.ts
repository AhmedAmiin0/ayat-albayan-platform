/** Shows a picture in a <video>; the returned function takes it out again. */
export function showIn(el: HTMLVideoElement, picture: MediaStreamTrack | undefined): () => void {
  if (!picture) return () => undefined;
  const stream = new MediaStream([picture]);
  el.srcObject = stream;
  // Safari does not go on by itself when the source is replaced.
  void el.play().catch(() => undefined);
  return () => {
    // The next picture may be in it already.
    if (el.srcObject === stream) el.srcObject = null;
  };
}
