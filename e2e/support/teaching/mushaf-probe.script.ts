import { SEL } from './mushaf';

// Runs inside each room page before the app (addInitScript). Times are epoch milliseconds
// (performance.timeOrigin + performance.now()), comparable across the pages of one machine.
// - `log`: every word mark / pointer / shade and stage page / ready change, when the DOM got it
//   (attribute changes, and nodes inserted already carrying them, as after a late-join sync).
// - `sent`: every RTCDataChannel packet carrying the `mushaf` topic: its whole size and the JSON
//   message inside it (the LiveKit envelope around it is not the app's message).
// - `tap` / `burst`: a click stamped in the same task, so a latency holds no test-runner delay.
// - `replay`: sends raw packet bytes on this page's reliable channel (a forged message).
// - `resources` / `measures`: Resource Timing of the mushaf files, the UI's own measures.
export const PROBE_JS = `(() => {
  const now = () => performance.timeOrigin + performance.now();
  const WORD = ${JSON.stringify(SEL.word)};
  const STAGE = ${JSON.stringify(SEL.stage)};
  const log = [];
  const sent = [];
  const channels = [];
  const withoutSequence = (u) => {
    const out = [];
    let i = 0;
    const varint = () => {
      let v = 0, sh = 0, byte;
      do { byte = u[i++]; v += (byte & 0x7f) * 2 ** sh; sh += 7; } while (byte & 0x80);
      return v;
    };
    // The length is read before it is added: `i += varint()` would add to the old index.
    const skipBytes = () => { const n = varint(); i += n; };
    const skip = { 0: () => varint(), 1: () => { i += 8; }, 2: skipBytes, 5: () => { i += 4; } };
    while (i < u.length) {
      const start = i;
      const key = varint();
      skip[key & 7]();
      if (key >>> 3 !== 16) out.push(...u.subarray(start, i));
    }
    return Uint8Array.from(out);
  };
  const stateOf = (el, a, t) => el.matches(STAGE)
    ? { k: 'stage', a, v: el.getAttribute('data-page'), r: el.getAttribute('data-ready'), t }
    : { k: el.getAttribute('data-key'), a, v: el.getAttribute(a), r: null, t };
  const added = (node, t) => {
    if (node.nodeType !== 1) return;
    const hits = [node, ...node.querySelectorAll(WORD + ',' + STAGE)];
    for (const el of hits) {
      if (el.matches(STAGE)) log.push(stateOf(el, 'data-page', t));
      if (!el.matches(WORD)) continue;
      for (const a of ['data-mark', 'data-pointed', 'data-shaded'])
        if (el.hasAttribute(a)) log.push(stateOf(el, a, t));
    }
  };
  const record = (muts) => {
    const t = now();
    for (const m of muts) {
      if (m.type === 'childList') { m.addedNodes.forEach((n) => added(n, t)); continue; }
      const el = m.target;
      if (el.matches(WORD) || el.matches(STAGE)) log.push(stateOf(el, m.attributeName, t));
    }
  };
  new MutationObserver(record).observe(document, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['data-mark', 'data-pointed', 'data-shaded', 'data-page', 'data-ready'],
  });
  const enc = new TextEncoder();
  const viewOf = (d) => new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  const bytesOf = (d) => ArrayBuffer.isView(d) ? viewOf(d)
    : d instanceof ArrayBuffer ? new Uint8Array(d) : enc.encode(String(d));
  const b64 = (u) => btoa(Array.from(u, (c) => String.fromCharCode(c)).join(''));
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (data) {
    if (!channels.includes(this)) channels.push(this);
    const u = bytesOf(data);
    const text = new TextDecoder().decode(u);
    if (text.includes('mushaf')) {
      const json = text.slice(text.indexOf('{"t":'), text.lastIndexOf('}') + 1);
      sent.push({ t: now(), n: u.length, m: enc.encode(json).length, json, raw: b64(u) });
    }
    return send.call(this, data);
  };
  const create = RTCPeerConnection.prototype.createDataChannel;
  RTCPeerConnection.prototype.createDataChannel = function (...args) {
    const ch = create.apply(this, args);
    channels.push(ch);
    return ch;
  };
  const tapAt = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const t = now();
    el.click();
    return t;
  };
  const after = (q) => log.find((e) => e.t >= q.since && e.k === q.k && e.v === q.v
    && (q.a === null || e.a === q.a) && (q.r === null || e.r === q.r));
  window.__mushafProbe = {
    log, sent,
    now,
    tap: (sel) => tapAt(sel),
    burst: (q) => new Promise((done) => {
      const times = [];
      const id = setInterval(() => {
        times.push(tapAt(q.sels[times.length]));
        if (times.length === q.sels.length) { clearInterval(id); done(times); }
      }, q.gapMs);
    }),
    arrival: (q) => after(q)?.t ?? null,
    keys: () => Array.from(document.querySelectorAll(WORD), (el) => el.getAttribute('data-key')),
    marked: () => document.querySelectorAll(WORD + '[data-mark]').length,
    resources: () => performance.getEntriesByType('resource')
      .filter((e) => e.name.includes('/mushaf/'))
      .map((e) => ({ name: e.name, end: performance.timeOrigin + e.responseEnd })),
    measures: (name) => performance.getEntriesByName(name, 'measure').map((e) => e.duration),
    // Drops DataPacket.sequence (field 16): a replayed number would make receivers drop this
    // sender's later real packets as duplicates (livekit-client's reliable dedup).
    replay: (raw) => {
      const ch = channels.find((c) => c.label === '_reliable' && c.readyState === 'open');
      if (!ch) return false;
      send.call(ch, withoutSequence(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))));
      return true;
    },
  };
})();`;
