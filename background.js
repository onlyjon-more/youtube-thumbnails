// Saves the thumbnails picked in the popup. Each one is checked first: when a video has no
// 1280x720 thumbnail (non-HD uploads), the next size down is saved instead.
import { DEFAULTS, SIZES, SIZE_LABEL, buildFilename, thumbUrl } from './thumb-core.js';

let batches = [];
const ports = new Set();
const ready = chrome.storage.session.get('batches').then((s) => { batches = s.batches || []; });
let persistTimer;
function changed() {
  for (const p of ports) { try { p.postMessage({ type: 'state', batches }); } catch (_) { /* closed */ } }
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => chrome.storage.session.set({ batches }), 300);
}

async function bestUrl(id, size, format) {
  for (const name of SIZES[size] || SIZES.max) {
    const url = thumbUrl(id, name, format);
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) return { url, size: SIZE_LABEL[name] };
    } catch (_) { /* try next size */ }
  }
  // Older videos may lack WebP versions: fall back to JPEG.
  if (format === 'webp') return bestUrl(id, size, 'jpg');
  return null;
}

async function runBatch(batch, s) {
  const width = Math.max(2, String(batch.total).length);
  let next = 0;
  const worker = async () => {
    while (next < batch.items.length && !batch.cancelled) {
      const item = batch.items[next++];
      try {
        const found = await bestUrl(item.id, s.size, s.format);
        if (!found) throw new Error('no thumbnail');
        const ext = found.url.endsWith('.webp') ? 'webp' : 'jpg';
        const filename = buildFilename(s, batch.channel, item, item.n, width, ext, batch.tab);
        await chrome.downloads.download({ url: found.url, filename, saveAs: !!s.saveAs, conflictAction: 'uniquify' });
        batch.done++;
        if (found.size !== '1280×720' && s.size === 'max') batch.smaller++;
        batch.last = filename.split('/').pop();
        batch.folder = filename.split('/').slice(0, -1).join('/');
      } catch (e) {
        batch.failed.push(item.title || item.id);
      }
      changed();
    }
  };
  // A few at a time: quick, without flooding YouTube's image server.
  await Promise.all([worker(), worker(), worker()]);
  batch.status = batch.cancelled ? 'cancelled' : 'done';
  changed();
}

let seq = Date.now();
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'popup') return;
  ports.add(port);
  port.onDisconnect.addListener(() => ports.delete(port));
  ready.then(changed);
  port.onMessage.addListener(async (msg) => {
    await ready;
    if (msg.type === 'save') {
      const s = { ...DEFAULTS, ...((await chrome.storage.sync.get('settings')).settings || {}), ...(msg.overrides || {}) };
      const batch = { id: `b${(seq++).toString(36)}`, channel: msg.channel, tab: msg.tab, total: msg.total, items: msg.items, done: 0, smaller: 0, failed: [], status: 'running', last: '', folder: '' };
      batches.unshift(batch);
      changed();
      runBatch(batch, s);
    } else if (msg.type === 'cancel') {
      const b = batches.find((x) => x.id === msg.id);
      if (b) b.cancelled = true;
    } else if (msg.type === 'clear') {
      batches = batches.filter((b) => b.status === 'running');
      changed();
    }
  });
});
