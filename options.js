import { ACCENT, DEFAULTS, buildFilename } from './thumb-core.js';

document.documentElement.style.setProperty('--accent', matchMedia('(prefers-color-scheme: dark)').matches ? ACCENT.dark : ACCENT.light);

const SAMPLE = { id: 'aqz-KE-bpKQ', title: 'How we built the new studio #behindthescenes' };

const SECTIONS = [
  ['Thumbnails', [
    { key: 'size', type: 'select', label: 'Default size', hint: 'Largest is 1280×720. Videos uploaded below HD only have smaller thumbnails; then the next size down is saved.',
      options: [['max', 'Largest (1280×720)'], ['high', 'Medium (640×480)'], ['medium', 'Small (480×360)']] },
    { key: 'format', type: 'select', label: 'Default file type', hint: 'JPG opens everywhere. WebP is smaller with the same quality.', options: [['jpg', 'JPG'], ['webp', 'WebP']] },
  ]],
  ['File names', [
    { key: 'pattern', type: 'text', label: 'File name pattern', hint: 'Use {title} {channel} {id} {n}. {n} is the video\'s position on the channel page (01 = newest), so files sort in the same order.' },
    { key: 'folder', type: 'text', label: 'Folder inside Downloads', hint: 'You can use {channel} here too, so each channel gets its own folder.' },
    { key: 'removeHashtags', type: 'check', label: 'Remove #hashtags from titles' },
    { key: 'preview', type: 'preview', label: 'Example' },
    { key: 'saveAs', type: 'check', label: 'Ask where to save each file', hint: 'Not recommended when saving many thumbnails at once.' },
  ]],
];

const form = document.querySelector('#form');
let settings;

function field(f) {
  const wrap = document.createElement(f.type === 'check' ? 'label' : 'div');
  wrap.className = f.type === 'check' ? 'check' : 'field';
  if (f.type === 'check') {
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', id: f.key, checked: !!settings[f.key] });
    const text = document.createElement('span');
    text.textContent = f.label;
    if (f.hint) { const h = document.createElement('div'); h.className = 'hint'; h.textContent = f.hint; text.append(h); }
    wrap.append(input, text);
    return wrap;
  }
  const label = document.createElement(f.type === 'preview' ? 'span' : 'label');
  label.textContent = f.label;
  if (f.type !== 'preview') label.htmlFor = f.key;
  wrap.append(label);
  let input;
  if (f.type === 'select') {
    input = document.createElement('select');
    for (const [v, t] of f.options) input.append(new Option(t, v, false, String(v) === String(settings[f.key])));
  } else if (f.type === 'text') {
    input = Object.assign(document.createElement('input'), { type: 'text', value: settings[f.key] ?? '' });
  } else {
    input = document.createElement('div');
    input.className = 'preview';
  }
  input.id = f.key;
  wrap.append(input);
  if (f.hint) { const h = document.createElement('div'); h.className = 'hint'; h.textContent = f.hint; wrap.append(h); }
  return wrap;
}

function read() {
  const out = { ...settings };
  for (const [, fields] of SECTIONS) for (const f of fields) {
    const el = document.getElementById(f.key);
    if (f.type === 'check') out[f.key] = el.checked;
    else if (f.type !== 'preview') out[f.key] = el.value;
  }
  return out;
}

function preview() {
  const s = read();
  document.getElementById('preview').textContent = 'Downloads/' + buildFilename(s, 'Blender', SAMPLE, 7, 2, s.format === 'webp' ? 'webp' : 'jpg');
}

let timer;
function save() {
  settings = read();
  preview();
  clearTimeout(timer);
  timer = setTimeout(async () => {
    await chrome.storage.sync.set({ settings });
    const el = document.getElementById('saved');
    el.textContent = 'Saved';
    setTimeout(() => { el.textContent = ''; }, 1500);
  }, 250);
}

chrome.storage.sync.get('settings').then(({ settings: s }) => {
  settings = { ...DEFAULTS, ...(s || {}) };
  for (const [title, fields] of SECTIONS) {
    const fs = document.createElement('fieldset');
    const lg = document.createElement('legend');
    lg.textContent = title;
    fs.append(lg, ...fields.map(field));
    form.append(fs);
  }
  const actions = document.createElement('div');
  actions.className = 'actions';
  const reset = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Reset to defaults' });
  reset.addEventListener('click', async () => { await chrome.storage.sync.set({ settings: { ...DEFAULTS } }); location.reload(); });
  actions.append(reset, Object.assign(document.createElement('span'), { className: 'saved', id: 'saved' }));
  form.append(actions);
  form.addEventListener('input', save);
  form.addEventListener('change', save);
  preview();
});
