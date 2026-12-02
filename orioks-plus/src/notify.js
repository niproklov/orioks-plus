// «Уведомления»: таблицы сайта показываются карточками. Элементы не переносятся и не удаляются,
// поэтому отметки, сортировка и кнопки «прочитано» работают как раньше.
(() => {
  if (!location.pathname.startsWith('/notification')) return;
  const Theme = globalThis.OrioksPlusTheme;
  const { el } = globalThis.OrioksPlus;
  const { icon } = globalThis.OrioksPlusIcons;
  const N = globalThis.OrioksPlusNews;
  // Назначение столбца определяется по его заголовку.
  const COLUMNS = { 'Дата': 'date', 'Название': 'title', 'Сообщение': 'kind', 'Дисциплина': 'discipline', 'Роль': 'role' };
  const added = (tag, props, ...children) => el(tag, { ...props, 'data-op-added': '' }, ...children);

  function prepare(grid) {
    const table = grid.querySelector(':scope > table');
    const head = [...(table?.querySelectorAll(':scope > thead > tr:first-child > *') || [])];
    const columns = head.map((th) => {
      if (th.querySelector('input[type=checkbox]')) return 'check';
      if (th.classList.contains('action-column')) return 'action';
      return COLUMNS[th.textContent.trim()] || 'extra';
    });
    if (!columns.includes('date') || !columns.includes('title')) return null; // незнакомая таблица остаётся как есть

    grid.classList.add('op-nt');
    if (columns.includes('check')) grid.classList.add('op-nt-selectable');
    head.forEach((th, i) => {
      th.classList.add('op-c-' + columns[i]);
      if (th.querySelector('a')) th.classList.add('op-sort');
      if (columns[i] === 'check') th.append(added('span', { class: 'op-check-label', onclick: () => th.querySelector('input').click() }, 'Выбрать все'));
    });
    if (!head.some((th) => th.matches('.op-sort, .op-c-check'))) table.querySelector('thead').classList.add('op-nt-bare');

    let unread = 0;
    for (const row of table.querySelectorAll(':scope > tbody > tr')) {
      if (row.cells.length !== columns.length) continue; // например, «Ничего не найдено»
      row.classList.add('op-nt-row');
      if (row.classList.contains('warning')) unread++;
      [...row.cells].forEach((cell, i) => {
        cell.classList.add('op-c-' + columns[i]);
        const value = cell.textContent.trim();
        if (['kind', 'discipline', 'role', 'extra'].includes(columns[i]) && (value === '' || value === '-')) cell.classList.add('op-empty');
        if (columns[i] === 'discipline' || columns[i] === 'role') cell.title = columns[i] === 'role' ? 'Роль' : 'Дисциплина';
        // У ссылки-значка появляется подпись.
        if (columns[i] === 'action') {
          const link = cell.querySelector('a');
          if (link && !link.textContent.trim()) link.append(added('span', {}, link.getAttribute('title') || 'Открыть'));
        }
      });
    }
    return { columns, unread };
  }

  /**
   * Поиск и фильтр по типу над таблицей уведомлений. Строки только скрываются.
   * Скрытые строки всегда без отметки, чтобы «Выделенные» не затронули то, чего не видно.
   */
  function tools(grid) {
    const table = grid.querySelector(':scope > table');
    const rows = [...table.querySelectorAll(':scope > tbody > tr.op-nt-row')];
    if (rows.length < 2) return null;
    const items = rows.map((row) => ({
      row,
      title: row.querySelector('td.op-c-title')?.textContent.trim() || '',
      kind: row.querySelector('td.op-c-kind')?.textContent.trim() || '',
      box: row.querySelector('input[type=checkbox]'),
    }));
    const kinds = [...new Set(items.map((i) => i.kind).filter((k) => k && k !== '-'))];
    const state = { text: '', kind: '' };

    const status = el('span', { class: 'op-nt-status', role: 'status' });
    const input = el('input', { type: 'search', placeholder: 'Поиск по названию', 'aria-label': 'Поиск по названию', autocomplete: 'off', spellcheck: 'false' });
    const clear = el('button', { type: 'button', class: 'op-nt-clear', 'aria-label': 'Очистить поиск', onclick: () => reset(true) }, icon('close', 16));
    clear.hidden = true;
    const chips = kinds.length > 1 ? el('div', { class: 'op-nt-chips' }, ['', ...kinds].map((k) => {
      const count = k ? items.filter((i) => i.kind === k).length : items.length;
      return el('button', { type: 'button', class: 'op-nt-chip', 'data-kind': k, 'aria-pressed': String(!k), onclick: () => { state.kind = k; apply(); } },
        `${k || 'Все'} · ${count}`);
    })) : null;
    const none = el('div', { class: 'op-nt-none' }, el('span', {}, 'Ничего не найдено.'),
      el('button', { type: 'button', class: 'op-nt-reset', onclick: () => reset(true) }, 'Сбросить'));
    none.hidden = true;
    const bar = added('div', { class: 'op-nt-tools' },
      el('label', { class: 'op-nt-search' }, icon('search', 18), input, clear), chips, status, none);

    const header = table.querySelector('thead input.select-on-check-all');
    const active = () => Boolean(state.text.trim() || state.kind);
    function apply() {
      let shown = 0;
      for (const it of items) {
        const hit = (!state.kind || it.kind === state.kind) && N.matches(it.title, state.text);
        it.row.classList.toggle('op-nt-off', !hit);
        if (hit) shown++;
        else if (it.box?.checked) it.box.checked = false;
      }
      if (header) header.checked = false;
      clear.hidden = !state.text;
      chips?.querySelectorAll('.op-nt-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === state.kind)));
      status.textContent = active() ? `Найдено ${shown} из ${items.length}` : '';
      none.hidden = shown > 0;
    }
    function reset(focus) {
      state.text = ''; state.kind = ''; input.value = '';
      apply();
      if (focus) input.focus();
    }
    input.addEventListener('input', () => { state.text = input.value; apply(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (input.value || state.kind)) { e.stopPropagation(); reset(false); } });
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
      if (!bar.isConnected || !bar.getClientRects().length) return;
      e.preventDefault();
      input.focus();
    });
    // «Выбрать все» при поиске отмечает только найденное; без поиска работает сайт.
    document.addEventListener('click', (e) => {
      if (e.target !== header || !active()) return;
      e.stopPropagation();
      for (const it of items) if (it.box) it.box.checked = header.checked && !it.row.classList.contains('op-nt-off');
    }, true);
    return bar;
  }

  function build() {
    const grids = [...document.querySelectorAll('.container.margin-top .grid-view')];
    const ready = grids.map((grid) => ({ grid, info: prepare(grid) })).filter((g) => g.info);
    if (!ready.length) return false;
    for (const { grid, info } of ready) {
      // Таблица с отметками — уведомления, таблица с дисциплинами — объявления.
      const name = info.columns.includes('discipline') ? 'Объявления' : 'Уведомления';
      const heading = added('div', { class: 'op-nt-heading' }, el('h2', {}, name),
        info.unread > 0 && el('span', {}, `непрочитанных: ${info.unread}`));
      // Заголовок ставится над всем блоком, включая панель «Отметить как прочтенные».
      (grid.closest('.container.margin-top > .row') || grid).before(heading);
      const bar = info.columns.includes('check') ? tools(grid) : null;
      if (bar) heading.after(bar);
    }
    return true;
  }

  async function start() {
    try {
      await Theme.loaded;
      let built = false;
      // Вид включается и выключается настройкой без перезагрузки.
      Theme.onChange((settings) => {
        if (settings.notify && !built) built = build();
        document.documentElement.classList.toggle('op-notify', settings.notify && built);
      });
    } catch (error) {
      console.warn('[Orioks Plus] уведомления остались в оригинальном виде:', error);
    }
    Theme.ready();
  }
  start();
})();
