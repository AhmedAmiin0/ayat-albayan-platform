/** Opens a web page over the app without leaving it; only an adapter talks to the platform. */
export interface BrowserTabPort {
  /** Resolves once the tab is shown; rejects with no browser or when the tab cannot open. */
  open(url: string): Promise<void>;
}
