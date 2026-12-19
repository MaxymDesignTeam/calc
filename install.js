// GitHub Pages version only: a quiet "Розширення" button with the extension's zip and how to install it.
const css = document.createElement('style');
css.textContent = `
.ext-dialog { width: min(440px, calc(100vw - 32px)); padding: 24px; color: var(--text); background: var(--panel); border: 1px solid var(--line-2); border-radius: 18px; box-shadow: var(--shadow-pop); }
.ext-dialog::backdrop { background: rgba(0, 0, 0, .55); }
.ext-dialog header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ext-dialog h2 { margin: 0; font-size: 17px; font-weight: 650; }
.ext-dialog p { margin: 6px 0 18px; color: var(--muted); }
.ext-dialog .btn { text-decoration: none; }
.ext-dialog ol { margin: 18px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; color: var(--text-2); }
.ext-dialog code { font: 600 12.5px ui-monospace, 'SF Mono', Consolas, Menlo, monospace; color: var(--accent); user-select: all; }
.ext-dialog small { display: block; margin-top: 16px; font-size: 12px; color: var(--muted); }
@media (max-width: 620px) { #installExt { display: none; } }`;
document.head.append(css);

const open = document.createElement('button');
open.type = 'button'; open.id = 'installExt'; open.className = 'btn btn--ghost btn--sm'; open.title = 'Встановити як розширення Chrome';
open.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Розширення';
document.querySelector('.topbar-right').prepend(open);

const d = document.createElement('dialog');
d.className = 'ext-dialog'; d.setAttribute('aria-labelledby', 'extTitle');
d.innerHTML = `
  <header><h2 id="extTitle">Розширення для Chrome</h2>
    <button type="button" class="icon-btn" data-x aria-label="Закрити"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
  <p>Цей самий калькулятор у боковій панелі або вікном зверху, на будь-якій сторінці.</p>
  <a class="btn btn--primary btn--block" href="punch-calc-extension.zip" download>Завантажити архів</a>
  <ol>
    <li>Розпакуйте архів і покладіть папку <b>Punch Calc</b> туди, де вона й лишиться: Chrome читає розширення з неї.</li>
    <li>Відкрийте в новій вкладці <code>chrome://extensions</code></li>
    <li>Увімкніть «Режим розробника» вгорі праворуч.</li>
    <li>Натисніть «Завантажити розпаковане» й виберіть папку <b>Punch Calc</b>.</li>
  </ol>
  <small>Саме не оновлюється. Щоб оновити, завантажте архів знову, замініть папку й натисніть ↻ на картці розширення.</small>`;
document.body.append(d);
open.addEventListener('click', () => d.showModal());
d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
