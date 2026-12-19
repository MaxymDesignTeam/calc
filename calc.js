// Punch Calc — what a task cost: voice-over + video generation + lip sync. Prices live in rates.js.
import { VOICE, CHARS_PER_SECOND, VIDEO, LIPSYNC, lipLabel } from './rates.js';

const $ = (id) => document.getElementById(id);
const STORE = 'punch-calc:v2', STORE_V1 = 'punch-calc:v1';
const COLORS = { voice: 'var(--c-voice)', higgsfield: 'var(--c-higgs)', kling: 'var(--c-kling)', lip: 'var(--c-lip)' };

/* ---------- state (kept in this browser): one tab per task ---------- */
const uid = () => Math.random().toString(36).slice(2, 9);
const blank = () => ({ id: uid(), task: '', voice: 'cartesia', script: '', manual: false, chars: '', video: {}, lip: [newRow()] });
// a new row is "Інше · сума в $", so it adds $0 until someone types a sum or picks a model
function newRow(model = 'other') { return { id: uid(), model, amount: '', count: '1' }; }
let book = load();                                        // { active: tab id, tabs: [...] }
let state = book.tabs.find((t) => t.id === book.active);  // the open tab; everything below works with it

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
// a row saved with a model that no longer exists turns into its service's row (old per-second VEED/sync rows) or 'Інше', emptied
function repair(s) {
  for (const r of s.lip) if (!LIPSYNC.some((m) => m.id === r.model)) { r.model = /^sync/.test(r.model) ? 'sync-credits' : /^(veed|fabric)/.test(r.model) ? 'veed-usd' : 'other'; r.amount = ''; }
  return { ...blank(), ...s };
}
function load() {
  const saved = read(STORE), old = saved ? null : read(STORE_V1); // v1 = the single calculator before tabs, becomes the first tab
  const tabs = (Array.isArray(saved?.tabs) ? saved.tabs : [old]).filter((s) => s && Array.isArray(s.lip)).map(repair);
  if (!tabs.length) tabs.push(blank());
  return { active: tabs.some((t) => t.id === saved?.active) ? saved.active : tabs[0].id, tabs };
}
// written at once, not debounced: the extension's popup can be closed at any moment
function save() { try { localStorage.setItem(STORE, JSON.stringify(book)); } catch {} }

/* ---------- numbers ---------- */
// a tiny safe arithmetic parser: + - * / ( ), "x"/"×" as multiply, comma as decimal point; trailing operators ignored
export function calc(input) {
  let s = String(input ?? '').trim().replace(/[xх×]/gi, '*').replace(/,/g, '.').replace(/\s+/g, '');
  s = s.replace(/[+\-*/.(]+$/, '');
  if (!s) return 0;
  let i = 0;
  const peek = () => s[i];
  const num = () => {
    if (peek() === '(') { i++; const v = sum(); if (peek() === ')') i++; return v; }
    if (peek() === '-') { i++; return -num(); }
    const m = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length; return parseFloat(m[0]);
  };
  const prod = () => { let v = num(); while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = num(); v = op === '*' ? v * r : v / r; } return v; };
  const sum = () => { let v = prod(); while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = prod(); v = op === '+' ? v + r : v - r; } return v; };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? Math.max(0, v) : NaN; } catch { return NaN; }
}
const n0 = (v) => (Number.isFinite(v) ? v : 0);
const money = (v) => '$' + n0(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const exact = (v) => '$' + n0(v).toFixed(4);
const int = (v) => Math.round(n0(v)).toLocaleString('uk-UA');
const nice = (v) => (Number.isInteger(v) ? String(v) : String(+v.toFixed(4)));
const dur = (s) => { s = Math.round(s); return s < 60 ? `${s} с` : `${Math.floor(s / 60)} хв ${String(s % 60).padStart(2, '0')} с`; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- the maths ---------- */
function compute() {
  const voice = VOICE.find((v) => v.id === state.voice);
  const words = state.script.trim() ? state.script.trim().split(/\s+/).length : 0;
  const chars = state.manual ? n0(calc(state.chars)) : state.script.length;
  const seconds = chars / CHARS_PER_SECOND;
  const voiceCost = voice ? chars * voice.perChar : 0;

  const video = VIDEO.map((v) => { const credits = n0(calc(state.video[v.id])); return { ...v, credits, cost: credits * v.perCredit }; });

  const lip = state.lip.map((r) => {
    const m = LIPSYNC.find((x) => x.id === r.model) || LIPSYNC[0];
    const count = Math.max(1, Math.round(n0(calc(r.count)) || 1));
    const amount = n0(calc(r.amount));
    const unit = m.unit === 'credit' ? amount * m.perCredit : amount;
    let detail = m.unit === 'credit' ? `${nice(amount)} кред.` : money(amount);
    if (count > 1) detail += ` × ${count}`;
    return { row: r, m, count, amount, cost: unit * count, detail };
  });

  const parts = [
    { key: 'voice', name: voice ? `Озвучка · ${voice.name}` : 'Озвучка', detail: voice ? `${int(chars)} симв.` : 'без озвучки', cost: voiceCost },
    ...video.map((v) => ({ key: v.id, name: v.name, detail: `${nice(v.credits)} кред.`, cost: v.cost })),
    { key: 'lip', name: 'Ліпсинк', detail: lip.filter((l) => l.cost > 0).length ? `${lip.filter((l) => l.cost > 0).reduce((a, l) => a + l.count, 0)} ген.` : '—', cost: lip.reduce((a, l) => a + l.cost, 0) },
  ];
  const total = parts.reduce((a, p) => a + p.cost, 0);
  return { voice, chars, words, seconds, voiceCost, video, lip, parts, total };
}

/* ---------- task tabs ---------- */
// https://tasks.punch.top/boards/DTA/tasks/DTA-3430 -> DTA-3430; any other text is shown as typed
export function taskLabel(task) {
  const s = String(task ?? '').trim();
  const key = /\/tasks\/([a-z][a-z0-9]*-\d+)/i.exec(s) || /^([a-z][a-z0-9]*-\d+)$/i.exec(s);
  return key ? key[1].toUpperCase() : s.replace(/^https?:\/\//i, '');
}
const isEmpty = (t) => JSON.stringify({ ...blank(), ...t, id: 0, voice: 0, lip: t.lip.map((r) => r.amount) }) === JSON.stringify({ ...blank(), id: 0, voice: 0, lip: t.lip.map(() => '') });
function renderTabs() {
  $('tabList').innerHTML = book.tabs.map((t) => {
    const name = taskLabel(t.task) || 'Нова таска', on = t === state;
    return `<div class="task-tab${on ? ' is-active' : ''}" data-tab="${t.id}">
      <button type="button" class="task-tab-name" aria-pressed="${on}" title="${esc(t.task.trim() || name)}">${esc(name)}</button>
      <button type="button" class="task-tab-x" data-close title="Закрити вкладку" aria-label="Закрити вкладку ${esc(name)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>`;
  }).join('');
}
function openTab(t) {
  state = t; book.active = t.id;
  save(); fill(); paint(); renderTabs();
  showActiveTab();
}
function showActiveTab() { // scrolls only the strip; scrollIntoView would move the page too
  const list = $('tabList'), a = list.querySelector('.is-active')?.getBoundingClientRect(), l = list.getBoundingClientRect(); if (!a) return;
  list.scrollLeft += a.left < l.left ? a.left - l.left : Math.max(0, a.right - l.right);
}
function addTab() {
  const t = blank(); t.voice = state.voice;
  book.tabs.push(t); openTab(t);
  scrollTo({ top: 0 }); $('task').focus();
}
function closeTab(id) {
  const i = book.tabs.findIndex((t) => t.id === id); if (i < 0) return;
  const [gone] = book.tabs.splice(i, 1);
  if (!book.tabs.length) book.tabs.push(blank());
  openTab(gone === state ? book.tabs[Math.min(i, book.tabs.length - 1)] : state);
  if (!isEmpty(gone)) toast(`Вкладку «${taskLabel(gone.task) || 'Нова таска'}» закрито`, () => { book.tabs.splice(i, 0, gone); openTab(gone); });
}
function bindTabs() {
  $('tabList').addEventListener('click', (e) => {
    const id = e.target.closest('[data-tab]')?.dataset.tab; if (!id) return;
    if (e.target.closest('[data-close]')) closeTab(id);
    else if (id !== state.id) openTab(book.tabs.find((t) => t.id === id));
  });
  $('addTab').addEventListener('click', addTab);
  // the same calculator open elsewhere (second window, popup + side panel): take its changes, stay on our own tab
  addEventListener('storage', (e) => {
    if (e.key !== STORE || !e.newValue) return;
    const mine = state.id;
    book = load();
    if (book.tabs.some((t) => t.id === mine)) book.active = mine;
    state = book.tabs.find((t) => t.id === book.active);
    fill(); paint(); renderTabs();
  });
}

/* ---------- static parts of the form ---------- */
function buildVoice() {
  const opts = [...VOICE.map((v) => ({ id: v.id, name: v.name })), { id: 'none', name: 'Без озвучки' }];
  $('voiceSeg').innerHTML = opts.map((o) => `<button type="button" role="radio" data-id="${o.id}">${esc(o.name)}</button>`).join('');
  $('voiceSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.voice = b.dataset.id; update();
  });
}
function buildVideo() {
  $('videoGrid').innerHTML = VIDEO.map((v) => `
    <div class="vcard" data-id="${v.id}">
      <div class="vcard-top"><b>${esc(v.name)}</b><span class="mono">${esc(v.note)}</span></div>
      <label class="unit-input"><input type="text" class="mono" inputmode="decimal" data-video="${v.id}" placeholder="0" aria-label="${esc(v.name)}: кредити" /><i>кред.</i></label>
      <div class="vcard-foot">
        <span class="chips">${v.quick.map((q) => `<button type="button" class="chip" data-add="${v.id}" data-n="${q}">+${q}</button>`).join('')}</span>
        <b class="mono" data-video-cost="${v.id}">$0.00</b>
      </div>
    </div>`).join('');
  $('videoGrid').addEventListener('input', (e) => { const id = e.target.dataset.video; if (id) { state.video[id] = e.target.value; update(); } });
  $('videoGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const input = document.querySelector(`[data-video="${b.dataset.add}"]`);
    const cur = input.value.trim();
    input.value = cur && cur !== '0' ? `${cur}+${b.dataset.n}` : b.dataset.n; // add to the expression, don't collapse it
    state.video[b.dataset.add] = input.value; update();
  });
}

/* ---------- lip-sync rows ---------- */
function rowHTML(r) {
  const groups = [['VEED', 'veed-usd'], ['sync.so', 'sync-credits sync-usd'], ['Інше', 'other'], ['LipDub', 'lipdub lipdub-credits']];
  const opt = (m) => `<option value="${m.id}"${m.id === r.model ? ' selected' : ''}>${esc(m.name)} · ${esc(m.note)}</option>`;
  return `
    <div class="lip-row" data-row="${r.id}">
      <label class="select"><select data-f="model" aria-label="Модель">${groups.map(([g, ids]) => `<optgroup label="${g}">${LIPSYNC.filter((m) => ids.split(' ').includes(m.id)).map(opt).join('')}</optgroup>`).join('')}</select><i class="select-btn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></i></label>
      <label class="unit-input"><input type="text" class="mono" inputmode="decimal" data-f="amount" value="${esc(r.amount)}" /><i data-unit></i></label>
      <label class="unit-input unit-input--count" title="Скільки разів генерували (дублі)"><i class="pre">×</i><input type="text" class="mono" inputmode="numeric" data-f="count" value="${esc(r.count)}" aria-label="Кількість генерацій" /></label>
      <b class="mono lip-cost" data-cost>$0.00</b>
      <button type="button" class="icon-btn" data-del title="Прибрати рядок" aria-label="Прибрати рядок"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <span class="lip-detail mono" data-detail></span>
    </div>`;
}
function renderRows() {
  $('lipRows').innerHTML = state.lip.map(rowHTML).join('');
}
function bindRows() {
  const box = $('lipRows');
  const rowOf = (el) => state.lip.find((r) => r.id === el.closest('[data-row]')?.dataset.row);
  box.addEventListener('input', (e) => { const r = rowOf(e.target), f = e.target.dataset.f; if (r && f) { r[f] = e.target.value; update(); } });
  box.addEventListener('change', (e) => {
    const r = rowOf(e.target);
    if (r && e.target.dataset.f === 'model') { r.model = e.target.value; update(); }
  });
  box.addEventListener('click', (e) => {
    if (!e.target.closest('[data-del]')) return;
    const r = rowOf(e.target);
    state.lip = state.lip.filter((x) => x !== r);
    if (!state.lip.length) state.lip.push(newRow());
    renderRows(); update();
  });
  $('addLip').addEventListener('click', () => {
    const last = state.lip[state.lip.length - 1];
    state.lip.push(newRow(last ? last.model : 'other'));
    renderRows(); update();
    box.querySelector('.lip-row:last-child [data-f=amount]')?.focus();
  });
}

/* ---------- paint ---------- */
let last = null;
function update() { save(); paint(); }
function paint() {
  const r = compute(); last = r;

  // voice
  for (const b of $('voiceSeg').children) { const on = b.dataset.id === state.voice; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on); }
  $('voiceNote').textContent = r.voice ? `${r.voice.note} · $${+(r.voice.perChar * 1000).toFixed(4)} за 1000 символів` : 'Озвучку не рахуємо — але тривалість тексту все одно підставиться в ліпсинк.';
  $('script').hidden = state.manual; $('chars').hidden = !state.manual;
  $('statChars').textContent = int(r.chars); $('statWords').textContent = int(r.words); $('statDur').textContent = dur(r.seconds);
  $('costVoice').textContent = money(r.voiceCost);

  // video
  for (const v of r.video) document.querySelector(`[data-video-cost="${v.id}"]`).textContent = money(v.cost);
  $('costVideo').textContent = money(r.video.reduce((a, v) => a + v.cost, 0));

  // lip sync
  for (const l of r.lip) {
    const el = document.querySelector(`[data-row="${l.row.id}"]`); if (!el) continue;
    const amount = el.querySelector('[data-f=amount]');
    el.querySelector('[data-unit]').textContent = { credit: 'кред.', usd: '$' }[l.m.unit];
    amount.placeholder = l.m.unit === 'credit' ? 'кредити' : 'сума';
    amount.classList.toggle('is-bad', Number.isNaN(calc(l.row.amount)));
    el.querySelector('[data-cost]').textContent = money(l.cost);
    el.querySelector('[data-detail]').textContent = l.cost > 0 && l.count > 1 ? l.detail : '';
  }
  $('costLip').textContent = money(r.parts.find((p) => p.key === 'lip').cost);
  $('lipHint').textContent = 'Вписуйте, скільки задача реально коштувала: VEED — у $, sync і LipDub — у кредитах або $ (кредит sync = $0.01, LipDub = $1.2).';

  // summary
  $('total').textContent = money(r.total);
  $('totalExact').textContent = `точно ${exact(r.total)}`;
  $('dockTotal').textContent = money(r.total);
  const shown = r.parts.filter((p) => p.cost > 0);
  $('bar').innerHTML = shown.map((p) => `<i style="flex:${p.cost};background:${COLORS[p.key] || COLORS.lip}"></i>`).join('');
  $('bar').classList.toggle('is-empty', !shown.length);
  $('lines').innerHTML = r.parts.map((p) => `
    <li class="${p.cost > 0 ? '' : 'is-zero'}">
      <i class="dot" style="background:${COLORS[p.key] || COLORS.lip}"></i>
      <span class="line-name">${esc(p.name)}<small>${esc(p.detail)}</small></span>
      <span class="line-cost mono">${money(p.cost)}<small>${r.total > 0 ? Math.round((p.cost / r.total) * 100) : 0}%</small></span>
    </li>`).join('');
}

/* ---------- report ---------- */
function report() {
  const r = last || compute();
  const when = new Date().toLocaleString('uk-UA', { dateStyle: 'short', timeStyle: 'short' });
  const pct = (c) => (r.total > 0 ? ` (${Math.round((c / r.total) * 100)}%)` : '');
  const out = [
    `📊 Вартість таски: ${state.task.trim() || 'без назви'}`,
    `🕒 ${when}`,
    `💰 Разом: ${money(r.total)} (точно ${exact(r.total)})`,
    '',
  ];
  if (r.voice && r.chars > 0) out.push(`🎙 Озвучка · ${r.voice.name}: ${int(r.chars)} симв. (≈ ${dur(r.seconds)}) → ${money(r.voiceCost)}${pct(r.voiceCost)}`);
  const vids = r.video.filter((v) => v.cost > 0);
  if (vids.length) {
    out.push('🎬 Відео:');
    for (const v of vids) out.push(`   • ${v.name}: ${nice(v.credits)} кред. → ${money(v.cost)}${pct(v.cost)}`);
  }
  const lips = r.lip.filter((l) => l.cost > 0);
  if (lips.length) {
    out.push('👄 Ліпсинк:');
    for (const l of lips) out.push(`   • ${lipLabel(l.m)}: ${l.detail} → ${money(l.cost)}${pct(l.cost)}`);
  }
  if (out.length === 4) out.push('Поки що нічого не пораховано.');
  return out.join('\n');
}
async function copy() {
  const text = report();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
    document.execCommand('copy'); t.remove();
  }
  toast('Звіт скопійовано — можна вставляти в чат');
}
let toastT = 0;
function toast(msg, undo) {
  const t = $('toast'); t.textContent = msg; t.classList.add('is-on');
  const hide = () => t.classList.remove('is-on');
  if (undo) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Повернути';
    b.addEventListener('click', () => { hide(); undo(); }); t.append(b);
  }
  clearTimeout(toastT); toastT = setTimeout(hide, undo ? 8000 : 2400);
}

/* ---------- wiring ---------- */
function fill() {
  $('task').value = state.task; $('script').value = state.script; $('chars').value = state.chars; $('manualChars').checked = state.manual;
  for (const v of VIDEO) document.querySelector(`[data-video="${v.id}"]`).value = state.video[v.id] ?? '';
  renderRows();
}
buildVoice(); buildVideo(); bindRows(); bindTabs(); fill(); update(); renderTabs(); showActiveTab();

$('task').addEventListener('input', (e) => { state.task = e.target.value; save(); renderTabs(); showActiveTab(); });
$('script').addEventListener('input', (e) => { state.script = e.target.value; update(); });
$('chars').addEventListener('input', (e) => { state.chars = e.target.value; update(); });
$('manualChars').addEventListener('change', (e) => {
  state.manual = e.target.checked;
  if (state.manual && !state.chars && state.script) state.chars = String(state.script.length), $('chars').value = state.chars;
  update(); (state.manual ? $('chars') : $('script')).focus();
});
for (const id of ['copy', 'copyTop', 'copyDock']) $(id).addEventListener('click', copy);
$('reset').addEventListener('click', () => {
  if (isEmpty(state)) return;
  const t = state, before = structuredClone(t);
  const put = (v) => { const now = book.tabs.find((x) => x.id === t.id); if (now) { Object.assign(now, v, { id: t.id }); openTab(now); } };
  put(blank()); toast('Поля очищено', () => put(before));
});

// math fields keep what was typed ("50+50+200") so it can be checked later; Enter just leaves the field
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input.mono')) e.target.blur(); });
// ⌘/Ctrl + Shift + C copies the report from anywhere
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); copy(); } });
// the phone dock hides while the real summary is on screen
new IntersectionObserver(([en]) => $('dock').classList.toggle('is-hidden', en.isIntersecting), { threshold: 0.2 }).observe(document.querySelector('.summary'));
