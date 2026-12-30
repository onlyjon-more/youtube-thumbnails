import { ACCENT, DEFAULTS, loadMore, scanChannel } from './thumb-core.js';

const $ = (s) => document.querySelector(s);
const port = chrome.runtime.connect({ name: 'popup' });
document.documentElement.style.setProperty('--accent', matchMedia('(prefers-color-scheme: dark)').matches ? ACCENT.dark : ACCENT.light);

let tabId = null;
let data = null; // { channel, tab, videos }
const checked = new Set();

function message(text, isError) {
  const p = document.createElement('p');
  p.className = isError ? 'error' : 'muted';
  p.textContent = text;
  $('#channel').replaceChildren(p);
  $('#pick').hidden = true;
}

async function scan() {
  const [r] = await chrome.scripting.executeScript({ target: { tabId }, func: scanChannel });
  return r && r.result;
}

function renderHeader() {
  const tabName = { videos: 'Videos', shorts: 'Shorts', streams: 'Live', featured: 'Home' }[data.tab] || 'This page';
  const name = document.createElement('p');
  name.className = 'title';
  name.textContent = data.channel || 'YouTube';
  const meta = document.createElement('p');
  meta.className = 'meta';
  meta.textContent = `${tabName} · ${data.videos.length} video${data.videos.length === 1 ? '' : 's'} found`;
  $('#channel').replaceChildren(name, meta);
  if (data.tab !== 'videos' && data.tab !== 'shorts' && data.tab !== 'streams') {
    const hint = document.createElement('p');
    hint.className = 'count';
    hint.textContent = 'Tip: open the channel\'s Videos (or Shorts) tab to list all of its uploads.';
    $('#channel').append(hint);
  }
}

function renderList() {
  const list = $('#list');
  const have = new Set([...list.children].map((li) => li.dataset.id));
  for (const [i, v] of data.videos.entries()) {
    if (have.has(v.id)) continue;
    const li = document.createElement('li');
    li.dataset.id = v.id;
    li.dataset.title = v.title.toLowerCase();
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: checked.has(v.id) });
    box.setAttribute('aria-label', v.title);
    const img = Object.assign(document.createElement('img'), { src: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, alt: '', loading: 'lazy' });
    const t = document.createElement('span');
    t.className = 't';
    if (v.isShort) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = 'Short'; t.append(b); }
    t.append(`${i + 1}. ${v.title}`);
    li.append(box, img, t);
    li.addEventListener('click', (e) => {
      if (e.target !== box) box.checked = !box.checked;
      box.checked ? checked.add(v.id) : checked.delete(v.id);
      updateSave();
    });
    list.append(li);
  }
  applyFilter();
  updateSave();
}

function applyFilter() {
  const q = $('#filter').value.trim().toLowerCase();
  for (const li of $('#list').children) li.hidden = !!q && !li.dataset.title.includes(q);
}

function updateSave() {
  const n = checked.size;
  $('#save').disabled = !n;
  $('#save').textContent = n ? `Save ${n} thumbnail${n === 1 ? '' : 's'}` : 'Tick the videos you want';
}

$('#filter').addEventListener('input', applyFilter);
$('#all').addEventListener('click', () => {
  for (const li of $('#list').children) if (!li.hidden) { checked.add(li.dataset.id); li.querySelector('input').checked = true; }
  updateSave();
});
$('#none').addEventListener('click', () => {
  for (const li of $('#list').children) if (!li.hidden) { checked.delete(li.dataset.id); li.querySelector('input').checked = false; }
  updateSave();
});
$('#more').addEventListener('click', async () => {
  const btn = $('#more');
  btn.disabled = true;
  btn.textContent = 'Loading…';
  const before = data.videos.length;
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId }, func: loadMore });
    data = await scan();
    renderHeader();
    renderList();
    const res = (r && r.result) || {};
    btn.textContent = data.videos.length > before ? 'Load more videos' : res.end ? 'All videos are loaded' : 'Nothing new yet. Try again';
  } finally {
    btn.disabled = false;
  }
});
$('#save').addEventListener('click', () => {
  const items = data.videos.map((v, i) => ({ ...v, n: i + 1 })).filter((v) => checked.has(v.id));
  port.postMessage({ type: 'save', channel: data.channel, tab: data.tab, total: data.videos.length, items, overrides: { size: $('#size').value, format: $('#format').value } });
});

port.onMessage.addListener((msg) => {
  if (msg.type !== 'state') return;
  $('#queue-section').hidden = !msg.batches.length;
  $('#queue').replaceChildren(...msg.batches.map((b) => {
    const li = document.createElement('li');
    li.className = 'job';
    li.dataset.s = b.status === 'running' ? 'downloading' : b.failed.length && !b.done ? 'error' : b.status;
    const row = document.createElement('div');
    row.className = 'job-row';
    const t = document.createElement('span');
    t.className = 'job-title';
    t.textContent = `${b.channel}: ${b.items.length} thumbnail${b.items.length === 1 ? '' : 's'}`;
    row.append(t);
    if (b.status === 'running') {
      const c = Object.assign(document.createElement('button'), { className: 'link job-btn', textContent: 'Cancel' });
      c.onclick = () => port.postMessage({ type: 'cancel', id: b.id });
      row.append(c);
    }
    const bar = document.createElement('div');
    bar.className = 'bar';
    const fill = document.createElement('span');
    fill.style.width = `${Math.round(((b.done + b.failed.length) / b.items.length) * 100)}%`;
    bar.append(fill);
    const st = document.createElement('div');
    st.className = 'job-status';
    const parts = [`${b.done} of ${b.items.length} saved`];
    if (b.folder) parts.push(`in Downloads/${b.folder}`);
    if (b.smaller) parts.push(`${b.smaller} only had a smaller size`);
    if (b.failed.length) parts.push(`${b.failed.length} failed`);
    if (b.status === 'cancelled') parts.push('cancelled');
    st.textContent = parts.join(' · ');
    li.append(row, bar, st);
    return li;
  }));
});
$('#clear').addEventListener('click', () => port.postMessage({ type: 'clear' }));

(async () => {
  const s = { ...DEFAULTS, ...((await chrome.storage.sync.get('settings')).settings || {}) };
  $('#size').value = s.size;
  $('#format').value = s.format;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/(www\.|m\.)?youtube\.com\//.test(tab.url || '')) {
    message('Open a YouTube channel and go to its Videos tab, then click the icon again.');
    return;
  }
  tabId = tab.id;
  try {
    data = await scan();
    if (!data || !data.videos.length) {
      message('No videos on this page yet. Open a channel\'s Videos tab and wait for it to load, then click the icon again.');
      return;
    }
    renderHeader();
    $('#pick').hidden = false;
    renderList();
  } catch (e) {
    message(`Couldn't read this page: ${e.message || e}`, true);
  }
})();
