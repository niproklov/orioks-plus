// «Уведомления»: таблицы сайта показываются карточками. Элементы не переносятся и не удаляются,
// поэтому отметки, сортировка и кнопки «прочитано» работают как раньше.
(() => {
  if (!location.pathname.startsWith('/notification')) return;
  const Theme = globalThis.OrioksPlusTheme;
  const { el } = globalThis.OrioksPlus;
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
