// Новый вид вкладки «Новости» на главной: поиск, группы по месяцам или по курсам, пометка непрочитанных.
// Оригинальная таблица остаётся на странице и скрывается только пока новый вид построен. Ничего не отмечается прочитанным.
(async () => {
  const Theme = globalThis.OrioksPlusTheme;
  if (location.pathname !== '/' || document.getElementById('orioks-plus-news')) return;

  const N = globalThis.OrioksPlusNews;
  const F = globalThis.OrioksPlusFiles;
  const { icon } = globalThis.OrioksPlusIcons;
  const { store, getSettings, pageFetch, el } = globalThis.OrioksPlus;
  const page = document.documentElement;
  let host;

  try {
    const pane = document.getElementById('news');
    const table = pane?.querySelector(':scope > table');
    const settings = await getSettings();
    if (!table || !settings.news) return;

    const items = N.parseItems([...table.querySelectorAll('tr')].map((tr) => ({
      dateText: tr.cells[0]?.textContent, title: tr.cells[1]?.textContent, href: tr.cells[2]?.querySelector('a[href]')?.getAttribute('href'), base: location.href,
    })));
    // Строки есть, но ни одна не распознана — формат изменился, остаётся сайт как есть.
    if (!items.length) return;

    const ui = { group: 'months', tab: 'news', ...(await store.get('newsUi')) };
    const teachersEnabled = settings.teachers !== false && Boolean(globalThis.OrioksPlusTeachers?.create);
    const query = { text: '', filter: 'all' };
    let overrides = new Map();
    let starts = F.semesterStarts(await store.get('semesters'));
    let semestersState = '';
    let unread = new Set();
    let unreadKnown = false;
    let jumpTo = '';

    const idsIn = (nodes) => new Set([...nodes].map((a) => N.newsId(a.getAttribute('href'))).filter(Boolean));
    // Сразу известны уведомления из колокольчика, полный список приходит со страницы «Уведомления».
    unread = idsIn(document.querySelectorAll('.notifications-list .notification-link[href]'));

    async function loadUnread() {
      try {
        const response = await pageFetch('/notification/index', { credentials: 'same-origin' });
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!doc.querySelector('.container.margin-top .grid-view table')) throw new Error('нет таблицы');
        unread = idsIn(doc.querySelectorAll('.container.margin-top .grid-view tr.warning a[href]'));
        unreadKnown = true;
      } catch { /* остаются уведомления из колокольчика */ }
      render();
    }

    /** Даты семестров нужны для курсов и недель: берутся из «Обучения». */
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
      teachers?.render();
    }

    // ---------- Каркас ----------
    const countText = el('span', { class: 'muted', role: 'status' });
    const input = el('input', { type: 'search', placeholder: 'Поиск по заголовку', 'aria-label': 'Поиск по заголовку', autocomplete: 'off', spellcheck: 'false' });
    const clear = el('button', { type: 'button', class: 'clear', 'aria-label': 'Очистить поиск', onclick: () => { input.value = ''; setQuery(''); input.focus(); } }, icon('close', 16));
    clear.hidden = true;
    const controls = el('div', { class: 'controls' });
    const notice = el('p', { class: 'notice', role: 'status' });
    notice.hidden = true;
    const found = el('p', { class: 'found', role: 'status' });
    const list = el('div', { class: 'list' });
    const newsPane = el('div', { class: 'pane', id: 'op-news-pane', role: 'tabpanel' },
      el('label', { class: 'search' }, icon('search', 18), input, clear),
      controls, notice, found, list);
    const tabBadge = el('span', { class: 'badge' });
    tabBadge.hidden = true;
    const tabNews = el('button', { type: 'button', role: 'tab', class: 'tab', 'aria-controls': 'op-news-pane', onclick: () => setTab('news') },
      icon('news', 18), el('span', {}, 'Новости ВУЗа'));
    const tabTeachers = el('button', { type: 'button', role: 'tab', class: 'tab', 'aria-controls': 'op-teachers', onclick: () => setTab('teachers') },
      icon('chat', 18), el('span', { class: 'long' }, 'Сообщения преподавателей'), el('span', { class: 'short' }, 'От преподавателей'), tabBadge);
    const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Раздел' }, tabNews, tabTeachers);
    tabs.hidden = !teachersEnabled;
    const root = el('div', { class: 'root' },
      el('div', { class: 'head' }, el('h2', {}, 'Новости'), countText), tabs, newsPane);
    host = el('div', { id: 'orioks-plus-news' });
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(el('style', {}, globalThis.OrioksPlusNewsCss), root);

    // ---------- Сообщения преподавателей ----------
    let newsSummary = '';
    const teachers = teachersEnabled ? globalThis.OrioksPlusTeachers.create({
      el, icon, store, pageFetch, N, F, ui, shadow,
      starts: () => starts,
      setGroup: (group) => setGroup(group),
      onChange: () => updateTabs(),
    }) : null;
    if (teachers) newsPane.after(teachers.panel);
    const activeTab = () => (teachers && ui.tab === 'teachers' ? 'teachers' : 'news');
    function updateTabs() {
      const tab = activeTab();
      tabNews.setAttribute('aria-selected', String(tab === 'news'));
      tabTeachers.setAttribute('aria-selected', String(tab === 'teachers'));
      tabNews.tabIndex = tab === 'news' ? 0 : -1;
      tabTeachers.tabIndex = tab === 'teachers' ? 0 : -1;
      const fresh = teachers ? teachers.newCount() : 0;
      tabBadge.hidden = !fresh;
      tabBadge.textContent = String(fresh);
      tabTeachers.setAttribute('aria-label', 'Сообщения преподавателей' + (fresh ? `, новых: ${fresh}` : ''));
      countText.textContent = tab === 'teachers' ? teachers.summary() : newsSummary;
    }
    function setTab(tab, focus = false) {
      ui.tab = teachers && tab === 'teachers' ? 'teachers' : 'news';
      store.set('newsUi', { group: ui.group, tab: ui.tab });
      newsPane.hidden = activeTab() !== 'news';
      if (teachers) teachers.panel.hidden = activeTab() !== 'teachers';
      if (activeTab() === 'teachers') teachers.show();
      updateTabs();
      if (focus) (activeTab() === 'teachers' ? tabTeachers : tabNews).focus();
    }
    tabs.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      setTab(activeTab() === 'news' ? 'teachers' : 'news', true);
    });

    const activeInput = () => (activeTab() === 'teachers' ? teachers.input : input);
    function setQuery(text) {
      query.text = text;
      clear.hidden = !text;
      overrides = new Map();
      render(true);
    }
    input.addEventListener('input', () => setQuery(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; setQuery(''); } });
    // «/» переводит курсор в поиск, как на многих сайтах.
    document.addEventListener('keydown', (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]');
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!host.isConnected || !host.getClientRects().length) return;
        e.preventDefault();
        activeInput().focus();
        activeInput().select();
      }
    });

    // ---------- Отрисовка ----------
    const searching = () => query.text.trim() !== '' || query.filter !== 'all';
    const modeOf = () => (ui.group === 'courses' && starts.length ? 'courses' : 'months');
    const totals = new Map();
    const treeFor = (mode, source) => (mode === 'courses' ? N.byCourses(source, starts) : N.byMonths(source));
    const walk = (nodes, fn) => nodes.forEach((n) => { fn(n); if (n.children) walk(n.children, fn); });

    const shortDate = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + (d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`);
    function row(it) {
      const mine = unread.has(it.id);
      const title = el('span', { class: 'title' }, N.highlight(it.title, query.text).map((p) => (p.hit ? el('mark', {}, p.text) : p.text)));
      return el('li', { class: 'row' + (mine ? ' unread' : '') },
        el('a', { href: it.url, title: it.title },
          mine && el('span', { class: 'sr' }, 'Не прочитано. '),
          el('time', { datetime: it.date.toISOString(), title: it.dateText }, shortDate(it.date)), title,
          el('span', { class: 'tag' }, 'Новость'),
          el('span', { class: 'when' }, shortDate(it.date) + ' · Новость')));
    }

    function node(n, depth, open) {
      const isOpen = overrides.has(n.key) ? overrides.get(n.key) : searching() || open.has(n.key);
      const total = totals.get(n.key) ?? n.count;
      const size = n.count === total ? (depth === 2 ? String(n.count) : N.countTitle(n.count)) : `${n.count} из ${total}`;
      const meta = [n.note, n.range, size].filter(Boolean).join(' · ');
      const head = el('button', {
        type: 'button', class: 'gh d' + depth, 'aria-expanded': String(isOpen),
        onclick: () => { overrides.set(n.key, !isOpen); render(false, n.key); },
      }, icon('chevron', 16), el('span', { class: 'name' }, n.title), el('span', { class: 'meta' }, meta));
      let body = null;
      if (isOpen) body = n.children ? n.children.map((c) => node(c, depth + 1, open)) : el('ul', {}, n.items.map(row));
      return el('div', { class: 'node', 'data-key': n.key }, head, body);
    }

    const chip = (label, pressed, onClick, extra = {}) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed), onclick: onClick, ...extra }, label);
    const setFilter = (filter) => { query.filter = filter; overrides = new Map(); render(true); };
    const setGroup = (group) => { ui.group = group; store.set('newsUi', { group, tab: ui.tab }); overrides = new Map(); render(true); teachers?.render(true); if (group === 'courses') loadSemesters(); };

    function render(swap = false, focusKey = '') {
      const mode = modeOf();
      const full = treeFor(mode, items);
      totals.clear();
      walk(full, (n) => totals.set(n.key, n.count));

      const chosen = N.select(items, { query: query.text, filter: query.filter, unread, starts, now: new Date() });
      const tree = searching() ? treeFor(mode, chosen) : full;
      const open = N.defaultOpen(tree, mode);

      newsSummary = N.countTitle(items.length) + (unreadKnown ? ` · непрочитанных: ${unread.size}` : '');
      updateTabs();
      notice.hidden = !(ui.group === 'courses' && !starts.length);
      notice.textContent = semestersState === 'failed'
        ? 'Не удалось узнать даты семестров. Откройте «Обучение» и вернитесь сюда; пока записи разделены по месяцам.' : 'Узнаю даты семестров…';

      const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Группировка' },
        el('button', { type: 'button', 'aria-pressed': String(ui.group === 'months'), onclick: () => setGroup('months') }, 'Месяцы'),
        el('button', { type: 'button', 'aria-pressed': String(ui.group === 'courses'), onclick: () => setGroup('courses') }, 'Семестры'));
      const filters = el('div', { class: 'chips' },
        chip('Все', query.filter === 'all', () => setFilter('all')),
        unreadKnown && chip('Непрочитанные', query.filter === 'unread', () => setFilter('unread')),
        chip('За 30 дней', query.filter === 'month', () => setFilter('month')),
        starts.length > 0 && chip('Этот семестр', query.filter === 'semester', () => setFilter('semester')));
      const targets = N.jumpTargets(tree, mode);
      const jump = targets.length > 1 && el('div', { class: 'jump' }, 'Перейти:',
        targets.map((t) => chip(t.title, false, () => {
          const target = tree.find((g) => g.key === t.key);
          overrides.set(t.key, true);
          // У курса раскрываются семестры, чтобы за щелчком сразу были видны недели.
          target?.children?.forEach((c) => overrides.set(c.key, true));
          jumpTo = t.key;
          render();
        })));
      controls.replaceChildren(...[seg, filters, jump].filter(Boolean));

      found.hidden = !searching();
      found.textContent = searching() && chosen.length ? `Найдено ${chosen.length} из ${items.length}` : '';
      if (searching() && !chosen.length) {
        list.replaceChildren(el('div', { class: 'empty' }, 'Ничего не найдено.',
          el('div', {}, el('button', { type: 'button', onclick: () => { input.value = ''; query.text = ''; query.filter = 'all'; clear.hidden = true; overrides = new Map(); render(true); } }, 'Сбросить поиск и отбор'))));
      } else {
        list.replaceChildren(...tree.map((g) => node(g, 0, open)));
      }
      if (swap) { list.classList.remove('swap'); void list.offsetWidth; list.classList.add('swap'); }
      if (focusKey) shadow.querySelector(`[data-key="${CSS.escape(focusKey)}"] > .gh`)?.focus({ preventScroll: true });
      if (jumpTo) {
        const target = shadow.querySelector(`[data-key="${CSS.escape(jumpTo)}"] > .gh`);
        jumpTo = '';
        target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        target?.focus({ preventScroll: true });
      }
    }

    // ---------- Страница ----------
    Theme.onChange((settings) => root.classList.toggle('anim', settings.anim));
    table.before(host);
    page.classList.add('op-news');
    setTab(location.hash === '#teachers' ? 'teachers' : location.hash === '#archive' ? 'news' : ui.tab);
    render();
    Theme.ready();
    loadUnread();
    loadSemesters();
    teachers?.start();

    // Ссылка «Архив» из колокольчика приводит сюда же.
    const arrive = () => {
      if (location.hash === '#teachers' && teachers) { setTab('teachers'); host.scrollIntoView({ block: 'start' }); return; }
      if (location.hash !== '#archive') return;
      setTab('news');
      host.scrollIntoView({ block: 'start' });
      input.focus({ preventScroll: true });
    };
    addEventListener('hashchange', arrive);
    arrive();
  } catch (error) {
    host?.remove();
    page.classList.remove('op-news');
    console.warn('[Orioks Plus] новый вид «Новостей» отключён:', error);
  } finally {
    Theme.ready();
  }
})();
