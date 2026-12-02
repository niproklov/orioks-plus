// Новый вид «Личных файлов»: список или плитки, группы, окно ссылки с QR-кодом.
// Загрузка и удаление выполняются самим сайтом; оригинальная таблица остаётся на странице.
(async () => {
  const Theme = globalThis.OrioksPlusTheme;
  if (!location.pathname.startsWith('/personal/files') || document.getElementById('orioks-plus-files')) return;

  const F = globalThis.OrioksPlusFiles;
  const { icon, fileIcon, node } = globalThis.OrioksPlusIcons;
  const { store, getSettings, pageFetch, el } = globalThis.OrioksPlus;
  const page = document.documentElement;
  const tbody = document.getElementById('tbodyUserFiles');
  const row = tbody?.closest('.row');
  let bar, host;

  try {
    if (!tbody || !row || !(await getSettings()).files) return;

    function readFiles() {
      return [...tbody.querySelectorAll(':scope > tr')].map((tr) => {
        const cells = tr.querySelectorAll(':scope > td');
        const anchor = cells[1]?.querySelector('a[href]');
        const linkButton = tr.querySelector('button.link');
        const name = (anchor || cells[1])?.textContent.trim();
        const url = F.safeLink(linkButton?.getAttribute('data-link_in_button') || anchor?.getAttribute('href'), location.href);
        if (!name || !url) return null;
        const dateText = cells[0].textContent.trim();
        return {
          id: tr.id, name, url, open: F.safeLink(anchor?.getAttribute('href'), location.href) || url,
          dateText, date: F.parseDate(dateText), type: F.fileType(name),
          remove: tr.querySelector('button.delete'),
        };
      }).filter(Boolean);
    }

    let files = readFiles();
    // Строки есть, но ни одна не распознана — формат изменился, остаётся сайт как есть.
    if (!files.length && tbody.querySelector('tr')) return;

    const ui = { layout: 'list', group: 'months', ...(await store.get('filesUi')) };
    const saveUi = () => store.set('filesUi', ui);
    let starts = F.semesterStarts(await store.get('semesters'));
    let semestersState = '';

    /** Даты семестров нужны для учебных недель: берутся из «Обучения». */
    async function loadSemesters() {
      const newest = starts[starts.length - 1];
      if (semestersState || (newest && Date.now() - newest < 200 * 864e5)) return;
      semestersState = 'loading';
      try {
        const response = await pageFetch('/student/student', { credentials: 'same-origin' });
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const sems = JSON.parse(doc.getElementById('forang').textContent).sems.map((s) => ({ id: s.id, name: s.name, start: s.date_start || '' }));
        if (!F.semesterStarts(sems).length) throw new Error('нет дат');
        starts = F.semesterStarts(sems);
        await store.set('semesters', sems);
        semestersState = 'done';
      } catch {
        semestersState = starts.length ? 'done' : 'failed';
      }
      render();
    }

    // ---------- Окно со ссылкой ----------
    function qrCode(text) {
      const qr = globalThis.qrcode(0, 'M');
      qr.addData(text, 'Byte');
      qr.make();
      const n = qr.getModuleCount();
      const quiet = 4;
      let path = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
      const size = n + quiet * 2;
      return node('svg', { viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': 'QR-код ссылки на файл', 'shape-rendering': 'crispEdges' },
        node('rect', { class: 'qr-bg', width: size, height: size }), node('path', { class: 'qr-fg', d: path }));
    }

    const dialog = el('dialog', { 'aria-label': 'Ссылка на файл' });
    dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };

    function showLink(file) {
      const code = el('code', {}, file.url);
      const status = el('span', { role: 'status' });
      const copy = el('button', {
        type: 'button', class: 'act primary',
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(file.url);
            status.textContent = 'Скопировано';
          } catch {
            getSelection().selectAllChildren(code);
            status.textContent = 'Выделите ссылку и нажмите Ctrl+C';
          }
        },
      }, icon('copy', 16), 'Копировать');
      let picture;
      try { picture = el('div', { class: 'qr' }, qrCode(file.url)); } catch { picture = el('p', { class: 'muted' }, 'Ссылка слишком длинная для QR-кода.'); }
      dialog.replaceChildren(
        el('div', { class: 'dialog-head' }, el('b', {}, file.name),
          el('button', { type: 'button', class: 'close', 'aria-label': 'Закрыть', onclick: () => dialog.close() }, icon('close'))),
        picture, code,
        el('div', { class: 'dialog-foot' }, status, el('a', { class: 'act', href: file.open, target: '_blank', rel: 'noopener' }, 'Открыть'), copy));
      dialog.showModal();
      copy.focus();
    }

    // ---------- Список и плитки ----------
    let query = '';
    const nameLink = (f) => el('a', { class: 'name', href: f.open, target: '_blank', rel: 'noopener', title: `${f.name} · ${f.type.title}` },
      F.highlight(f.name, query).map((part) => (part.hit ? el('mark', {}, part.text) : part.text)));
    const actions = (f) => el('div', { class: 'actions' },
      // Атрибут download: браузер сохраняет файл, а не открывает его.
      el('a', { class: 'act download', href: f.open, download: f.name, title: 'Скачать', 'aria-label': `Скачать ${f.name}` }, icon('download', 16), el('span', {}, 'Скачать')),
      el('button', { type: 'button', class: 'act link', title: 'Ссылка и QR-код', 'aria-label': `Ссылка на ${f.name}`, onclick: () => showLink(f) }, icon('link', 16), el('span', {}, 'Ссылка')),
      f.remove && el('button', {
        type: 'button', class: 'act delete', title: 'Удалить', 'aria-label': `Удалить ${f.name}`,
        // Нажимается кнопка самого сайта: он спросит подтверждение и удалит файл.
        onclick: () => f.remove.click(),
      }, icon('trash', 16), el('span', {}, 'Удалить')));
    const stamp = (f, short) => (f.date
      ? el('time', { datetime: f.date.toISOString(), title: f.dateText },
        f.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) + (short ? '' : ', ' + f.date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })))
      : el('time', {}, f.dateText));
    const picture = (f, size) => fileIcon(f.type.category, f.type.ext, f.type.color, size);

    const list = (items) => el('ul', { class: 'list' }, items.map((f) => el('li', { 'data-id': f.id }, picture(f, 30), nameLink(f), stamp(f), actions(f))));
    const tiles = (items) => el('ul', { class: 'tiles' }, items.map((f) => el('li', { 'data-id': f.id }, picture(f, 52), nameLink(f), stamp(f, true), actions(f))));
    const count = (items) => el('small', {}, F.countTitle(items.length));

    let shown = files;
    function grouped() {
      if (ui.group === 'weeks') {
        if (!starts.length) {
          return [el('div', { class: 'notice', role: 'status' }, semestersState === 'failed'
            ? 'Не удалось узнать даты семестров. Откройте «Обучение» и вернитесь сюда; пока файлы разделены по месяцам.' : 'Узнаю даты семестров…'),
          months()];
        }
        return F.byWeeks(shown, starts).map((s) => el('section', {}, el('h3', {}, s.title, count(s.files)),
          s.weeks.map((w) => [w.title && el('h4', {}, w.title, ' ', count(w.files)), list(w.files)])));
      }
      return months();
    }
    const months = () => F.byMonths(shown).map((g) => el('section', {}, el('h3', {}, g.title, count(g.files)), list(g.files)));

    // ---------- Страница ----------
    const mount = (id) => {
      const element = el('div', { id });
      const shadow = element.attachShadow({ mode: 'open' });
      const root = el('div', { class: 'root' });
      shadow.append(el('style', {}, globalThis.OrioksPlusFilesCss), root);
      return { element, shadow, root };
    };
    // Верхняя строка стоит над зоной загрузки, список — под ней.
    const upper = mount('orioks-plus-files-bar');
    const lower = mount('orioks-plus-files');
    bar = upper.element;
    host = lower.element;
    const top = el('div', { class: 'top' });
    const content = el('div', { class: 'content' });
    // Поле поиска стоит отдельно от верхней строки: она перестраивается при каждом выборе, а поле не должно терять курсор.
    const input = el('input', { type: 'search', placeholder: 'Поиск по названию файла', 'aria-label': 'Поиск по названию файла', autocomplete: 'off', spellcheck: 'false' });
    const clear = el('button', { type: 'button', class: 'clear', 'aria-label': 'Очистить поиск', onclick: () => { input.value = ''; setQuery(''); input.focus(); } }, icon('close', 16));
    clear.hidden = true;
    const find = el('div', { class: 'find' }, el('label', { class: 'search' }, icon('search', 18), input, clear));
    const resetSearch = () => { input.value = ''; setQuery(''); input.focus(); };
    function setQuery(text) {
      query = text;
      clear.hidden = !text;
      render();
    }
    input.addEventListener('input', () => setQuery(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); resetSearch(); } });
    upper.root.append(top, find);
    lower.root.append(content, dialog);

    const segment = (label, options, current, onPick) => el('div', { class: 'seg', role: 'group', 'aria-label': label },
      options.map(([id, text, symbol]) => el('button', { type: 'button', 'data-choice': id, 'aria-pressed': String(current === id), onclick: () => onPick(id) }, symbol && icon(symbol, 16), text)));

    function change(patch) {
      Object.assign(ui, patch);
      saveUi();
      render();
      content.classList.remove('swap');
      void content.offsetWidth;
      content.classList.add('swap');
    }

    function render() {
      const focused = upper.shadow.activeElement?.dataset?.choice || (upper.shadow.activeElement?.tagName === 'SELECT' ? 'select' : '');
      let select = null;
      if (ui.layout === 'list') {
        select = el('select', { onchange: (e) => change({ group: e.target.value }) },
          el('option', { value: 'months' }, 'по месяцам'), el('option', { value: 'weeks' }, 'по курсам и учебным неделям'));
        select.value = ui.group;
      }
      shown = F.search(files, query);
      find.hidden = !files.length;
      top.replaceChildren(...[
        el('h2', {}, 'Личные файлы'),
        el('span', { class: 'muted', role: 'status' }, query.trim() ? `Найдено ${shown.length} из ${files.length}` : F.countTitle(files.length)),
        segment('Расположение', [['list', 'Список', 'list'], ['tiles', 'Плитки', 'tiles']], ui.layout, (layout) => change({ layout })),
        select && el('label', { class: 'group' }, 'Разделить', select),
      ].filter(Boolean));
      if (focused) (focused === 'select' ? top.querySelector('select') : top.querySelector(`[data-choice="${focused}"]`))?.focus({ preventScroll: true });

      // Оригинальная таблица скрывается, только когда новый вид строится.
      page.classList.add('op-files');
      const body = !files.length ? el('div', { class: 'empty' }, 'Файлов пока нет. Загрузите их в поле выше.')
        : !shown.length ? el('div', { class: 'empty' }, el('p', {}, `Ничего не найдено по запросу «${query.trim()}».`), el('button', { type: 'button', class: 'act', onclick: resetSearch }, 'Сбросить поиск'))
        : ui.layout === 'tiles' ? tiles(F.newestFirst(shown)) : grouped();
      content.replaceChildren(...[body].flat(Infinity).filter(Boolean));
      if (ui.layout === 'list' && ui.group === 'weeks') loadSemesters();
    }

    Theme.onChange((settings) => { for (const r of [upper.root, lower.root]) r.classList.toggle('anim', settings.anim); });
    row.before(bar);
    row.after(host);
    render();
    Theme.ready();

    // Сайт удаляет и добавляет строки таблицы сам — новый вид повторяет изменения.
    let timer;
    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => { files = readFiles(); render(); }, 100);
    }).observe(tbody, { childList: true, subtree: true });
  } catch (error) {
    bar?.remove();
    host?.remove();
    page.classList.remove('op-files');
    console.warn('[Orioks Plus] новый вид «Личных файлов» отключён:', error);
  } finally {
    Theme.ready();
  }
})();
