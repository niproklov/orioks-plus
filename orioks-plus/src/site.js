// Мелкие улучшения всех страниц ОРИОКС: компактная шапка, управление с клавиатуры, пустые списки.
(async () => {
  const { el } = globalThis.OrioksPlus;
  // Шапка в одну строку на широких окнах.
  document.documentElement.classList.add('op-compact');
  await globalThis.OrioksPlus.syncOrioksPage();

  // Строки, которые на сайте открываются только мышью, получают фокус и реагируют на Enter и пробел.
  function enableRows() {
    for (const row of document.querySelectorAll('tr[ng-click]:not([tabindex])')) {
      row.tabIndex = 0;
      row.addEventListener('keydown', (e) => {
        if (e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); row.click(); }
      });
    }
  }

  // Пустая таблица (только заголовки) получает объяснение.
  const LISTS = /^\/(student\/homework|portfolio\/list|social\/project_work\/project-list)/;
  function explainEmpty() {
    if (!LISTS.test(location.pathname)) return;
    for (const table of document.querySelectorAll('.container table.table')) {
      const empty = !table.querySelector('td');
      const note = table.nextElementSibling?.classList.contains('op-empty') ? table.nextElementSibling : null;
      if (empty && !note) table.after(el('p', { class: 'op-empty', role: 'status' }, 'Список пуст. Измените фильтры и нажмите «Искать».'));
      if (!empty && note) note.remove();
    }
  }

  let timer;
  const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { enableRows(); explainEmpty(); }, 400); };
  // Даём странице время загрузить списки, прежде чем называть их пустыми.
  setTimeout(() => {
    enableRows();
    explainEmpty();
    new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
  }, 1500);
})();
