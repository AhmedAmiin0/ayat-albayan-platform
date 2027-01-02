import type { Page } from '@playwright/test';

/** Records what a page's data channels send and hear, and its console, with the clock. */
export async function probe(page: Page, name: string): Promise<string[]> {
  const lines: string[] = [];
  const note = (text: string) => void lines.push(`${new Date().toISOString().slice(14)} ${name} ${text}`);
  page.on('console', (m) => note(m.text().slice(0, 420)));
  await page.addInitScript(`(() => {
    const text = (b) => {
      const bytes = b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
      return bytes.length + ' ' + new TextDecoder().decode(bytes).replace(/[^ -~]/g, '.').slice(0, 260);
    };
    const say = (...a) => console.log('[dc]', Math.round(performance.now()), ...a);
    const P = RTCDataChannel.prototype;
    const send = P.send;
    P.send = function (data) { if (this.label !== '_lossy') say('SEND', this.label, this.readyState, text(data)); return send.call(this, data); };
    const PC = RTCPeerConnection;
    let n = 0;
    window.RTCPeerConnection = class extends PC {
      constructor(...a) {
        super(...a);
        const id = 'pc' + (n += 1);
        say(id, 'made');
        this.addEventListener('connectionstatechange', () => say(id, 'state', this.connectionState));
        this.addEventListener('signalingstatechange', () => say(id, 'signal', this.signalingState));
        this.addEventListener('datachannel', (e) => {
          say(id, 'channel', e.channel.label, e.channel.readyState);
          e.channel.addEventListener('message', (m) => { if (e.channel.label !== '_lossy' && !(m.data instanceof Blob)) say('HEAR', e.channel.label, text(m.data)); });
        });
      }
      createDataChannel(label, o) {
        const c = super.createDataChannel(label, o);
        say('create', label);
        c.addEventListener('open', () => say('open', label));
        c.addEventListener('close', () => say('close', label));
        c.addEventListener('message', (m) => { if (label !== '_lossy' && !(m.data instanceof Blob)) say('HEAR', label, text(m.data)); });
        return c;
      }
    };
    const WS = window.WebSocket;
    window.WebSocket = class extends WS {
      constructor(...a) {
        super(...a);
        say('ws', String(a[0]).replace(/access_token=[^&]*/, '').slice(0, 90));
        this.addEventListener('close', (e) => say('ws closed', e.code));
      }
    };
  })();`);
  return lines;
}
