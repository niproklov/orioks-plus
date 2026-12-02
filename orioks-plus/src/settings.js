// Пункт «Orioks Plus» в меню профиля и окно настроек.
(() => {
  const Theme = globalThis.OrioksPlusTheme;
  const { icon } = globalThis.OrioksPlusIcons;
  const { el } = globalThis.OrioksPlus;
  const ext = globalThis.browser ?? globalThis.chrome;
  if (document.getElementById('orioks-plus-settings')) return;

  const css = `
:host { all: initial; }
dialog { width: min(460px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; padding: 0; border: 1px solid var(--op-border, #dbe3ec); border-radius: 16px; background: var(--op-surface, #fff); color: var(--op-text, #1d2733); color-scheme: var(--op-scheme, light); font: 14px/1.35 "Segoe UI", Roboto, Arial, sans-serif; }
dialog::backdrop { background: rgba(10, 15, 20, .55); }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
header { display: flex; align-items: center; gap: 10px; padding: 14px 18px 6px; }
h2 { margin: 0; flex: 1; font-size: 19px; }
header small { color: var(--op-muted, #556476); font-weight: 400; font-size: 12px; }
button { font: inherit; color: inherit; cursor: pointer; }
.close { display: inline-flex; padding: 6px; border: 0; border-radius: 8px; background: transparent; }
.close:hover { background: var(--op-hover, #eaf2f8); }
fieldset { margin: 0; padding: 8px 18px 12px; border: 0; }
legend { float: left; width: 100%; margin-bottom: 8px; padding: 0; font-weight: 700; }
.themes { clear: both; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
fieldset p { clear: both; margin: 0 0 4px; font-size: 12px; color: var(--op-muted, #556476); }
.theme { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 2px solid var(--op-border, #dbe3ec); border-radius: 12px; cursor: pointer; text-align: center; }
.theme input { position: absolute; opacity: 0; pointer-events: none; }
.theme:has(input:checked) { border-color: var(--op-accent, #0b6e99); background: var(--op-accent-soft, #def0fa); }
.theme:has(input:focus-visible), :focus-visible { outline: 3px solid #f0a020; outline-offset: 2px; }
.sample { height: 52px; border-radius: 7px; border: 1px solid rgba(0,0,0,.15); overflow: hidden; display: grid; grid-template-rows: 12px 1fr; }
.sample i { display: block; }
.sample span { display: flex; align-items: center; justify-content: center; font: 700 17px Georgia, serif; }
.theme small { font-size: 11px; color: var(--op-muted, #556476); }
.check { clear: both; display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; cursor: pointer; }
.check input { width: 18px; height: 18px; margin: 0; accent-color: var(--op-accent, #0b6e99); flex: none; }
.check small { display: block; color: var(--op-muted, #556476); font-size: 12px; }
footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 18px 16px; border-top: 1px solid var(--op-border, #dbe3ec); }
footer span { flex: 1; font-size: 12px; color: var(--op-muted, #556476); }
footer button { border: 1px solid var(--op-border, #dbe3ec); border-radius: 9px; padding: 7px 14px; background: var(--op-raised, #eef2f6); }
footer .primary { background: var(--op-accent, #0b6e99); border-color: var(--op-accent, #0b6e99); color: var(--op-accent-text, #fff); }
@media (prefers-reduced-motion: no-preference) { dialog[open].anim { animation: show .2s ease-out; } @keyframes show { from { opacity: 0; translate: 0 10px; } } }
`;

  // Образцы тем показывают их настоящие цвета независимо от выбранной.
  const SAMPLES = {
    soft: { nav: '#e6d8b9', bg: '#f3ecdc', text: '#43392c', note: 'для долгого чтения' },
    light: { nav: '#0b6e99', bg: '#ffffff', text: '#1d2733', note: 'обычная' },
    dark: { nav: '#17232f', bg: '#12161c', text: '#dce3ec', note: 'для вечера' },
  };
  const OPTIONS = [
    ['icons', 'Значки в меню', 'Вместо надписей «Практика», «Обучение» и других', false],
    ['anim', 'Плавные переходы и анимации', 'Не включаются, если в системе анимации отключены', false],
    ['study', 'Новый вид «Обучения»', '', true],
    ['resources', 'Новый вид «Ресурсов»', 'Окно на весь экран вместо страницы в новой вкладке', false],
    ['files', 'Новый вид «Личных файлов»', '', true],
    ['notify', 'Новый вид «Уведомлений»', '', false],
    ['news', 'Новый вид «Новостей» и архив', 'Поиск, группы по месяцам и семестрам на главной', true],
    ['teachers', 'Сообщения преподавателей в «Новостях»', 'Вкладка рядом с новостями ВУЗа; читает страницы предметов', true],
    ['miet', 'Новое расписание на miet.ru', '', false],
  ];
  const SECTIONS = ['study', 'resources', 'files', 'notify', 'news', 'teachers', 'miet'];

  const initial = {};
  const reload = el('button', { type: 'button', class: 'primary', onclick: () => location.reload() }, 'Обновить страницу');
  const note = el('span', { role: 'status' });
  const syncReload = () => {
    const s = Theme.settings();
    const needed = OPTIONS.some(([key, , , pageLevel]) => pageLevel && s[key] !== initial[key]);
    reload.hidden = !needed;
    note.textContent = needed ? 'Чтобы применить, обновите страницу.' : 'Изменения сохраняются сразу.';
  };

  const radios = Theme.THEMES.map((name) => {
    const sample = SAMPLES[name];
    const input = el('input', { type: 'radio', name: 'theme', value: name, onchange: () => Theme.set({ theme: name }) });
    const bar = el('i');
    bar.style.background = sample.nav;
    const text = el('span', {}, 'Аа');
    text.style.color = sample.text;
    const box = el('div', { class: 'sample' }, bar, text);
    box.style.background = sample.bg;
    return el('label', { class: 'theme' }, input, box, el('b', {}, Theme.NAMES[name]), el('small', {}, sample.note));
  });
  const check = ([key, title, hint]) => {
    const input = el('input', { type: 'checkbox', 'data-key': key, onchange: (e) => Theme.set({ [key]: e.target.checked }) });
    return el('label', { class: 'check' }, input, el('span', {}, title, hint && el('small', {}, hint)));
  };

  const dialog = el('dialog', { 'aria-labelledby': 'title' },
    el('header', {}, el('h2', { id: 'title' }, 'Orioks Plus ', el('small', {}, ext.runtime.getManifest().version)),
      el('button', { type: 'button', class: 'close', 'aria-label': 'Закрыть', onclick: () => dialog.close() }, icon('close'))),
    el('fieldset', {}, el('legend', {}, 'Тема'), el('div', { class: 'themes' }, radios)),
    el('fieldset', {}, el('legend', {}, 'Внешний вид'), OPTIONS.filter(([key]) => !SECTIONS.includes(key)).map(check)),
    el('fieldset', {}, el('legend', {}, 'Новые виды разделов'), el('p', {}, 'Снимите галочку, чтобы вернуть оригинальную страницу.'),
      OPTIONS.filter(([key]) => SECTIONS.includes(key)).map(check)),
    el('footer', {}, note, reload, el('button', { type: 'button', onclick: () => dialog.close() }, 'Готово')));
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };

  const host = el('div', { id: 'orioks-plus-settings' });
  host.attachShadow({ mode: 'open' }).append(el('style', {}, css), dialog);
  document.body.append(host);

  Theme.onChange((settings) => {
    for (const input of dialog.querySelectorAll('input[name=theme]')) input.checked = input.value === settings.theme;
    for (const input of dialog.querySelectorAll('input[data-key]')) input.checked = settings[input.dataset.key];
    dialog.classList.toggle('anim', settings.anim);
    syncReload();
  });

  async function open(event) {
    event?.preventDefault();
    await Theme.loaded;
    Object.assign(initial, Theme.settings());
    syncReload();
    document.querySelector('.navbar .dropdown.open')?.classList.remove('open');
    if (!dialog.open) dialog.showModal();
  }

  globalThis.OrioksPlusSettings = { open: () => open() };

  // Пункт в меню профиля: перед разделителем и выходом.
  const logout = document.querySelector('.navbar .dropdown-menu a[href*="/user/logout"]');
  const menu = logout?.closest('.dropdown-menu');
  if (!menu) return;
  const link = el('a', { href: '#orioks-plus', tabindex: '-1', onclick: open }, 'Orioks Plus');
  const entry = el('li', { class: 'op-menu-entry' }, link);
  (menu.querySelector(':scope > .divider') || logout.closest('li')).before(entry);
})();
