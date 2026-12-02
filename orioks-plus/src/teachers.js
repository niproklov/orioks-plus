// Вкладка «Сообщения преподавателей» внутри «Новостей». Страницы предметов только читаются (GET);
// на сайте ничего не отмечается. «Новое» помнится только в этом браузере.
(() => {
  const TTL = 10 * 60e3;

  /** Части абзаца из узлов страницы: текст и ссылки; всё остальное, включая разметку, отбрасывается. */
  function readBlocks(root) {
    const BLOCK = /^(DIV|P|UL|OL|LI|H[1-6]|BLOCKQUOTE|PRE|TABLE|TBODY|TR|TD)$/;
    const blocks = [];
    const inline = (node, parts) => {
      for (const ch of node.childNodes) {
        if (ch.nodeType === 3) parts.push({ text: ch.textContent });
        else if (ch.nodeType === 1) {
          if (ch.tagName === 'A') parts.push({ text: ch.textContent, href: ch.getAttribute('href') });
          else if (!/^(SCRIPT|STYLE|IMG|BR)$/.test(ch.tagName)) inline(ch, parts);
        }
      }
    };
    const walk = (node) => {
      let current = [];
      const flush = () => { if (current.length) blocks.push(current); current = []; };
      for (const ch of node.childNodes) {
        if (ch.nodeType === 1 && BLOCK.test(ch.tagName)) { flush(); walk(ch); }
        else if (ch.nodeType === 1 && ch.tagName === 'BR') flush();
        else if (ch.nodeType === 3) current.push({ text: ch.textContent });
        else if (ch.nodeType === 1) {
          if (ch.tagName === 'A') current.push({ text: ch.textContent, href: ch.getAttribute('href') });
          else inline(ch, current);
        }
      }
      flush();
    };
    if (root) walk(root);
    return blocks;
  }

  /** Строки сообщений со страницы «Новости дисциплины». */
  function readRows(doc, base) {
    const rows = [];
    for (const box of doc.querySelectorAll('.list-view > div:not(.summary)')) {
      const link = box.querySelector('h2 a[href]');
      if (!link) continue;
      const dates = [...box.children].find((c) => /Дата публикации/.test(c.textContent));
      rows.push({
        title: link.textContent, href: link.getAttribute('href'), base,
        datesText: dates?.textContent || '', footerText: box.querySelector('.post_footer')?.textContent || '',
        blocks: readBlocks(box.querySelector('.margin-top')),
      });
    }
    return rows;
  }

  function create(ctx) {
    const { el, icon, store, pageFetch, N, F, ui } = ctx;
    const T = globalThis.OrioksPlusTeachers.core;

    let items = [];
    let disciplines = [];
    let seen = new Set();
    let seenReady = false;
    let status = 'idle'; // idle | loading | refreshing | ready | failed
    let failed = 0;
    let loadedAt = 0;
    let started = false;
    let overrides = new Map();
    const opened = new Set();
    const query = { text: '', filter: 'all', subject: '' };
    let menuOpen = false;

    // ---------- Каркас ----------
    const input = el('input', { type: 'search', placeholder: 'Поиск по заголовку и тексту', 'aria-label': 'Поиск по заголовку и тексту', autocomplete: 'off', spellcheck: 'false' });
    const clear = el('button', { type: 'button', class: 'clear', 'aria-label': 'Очистить поиск', onclick: () => { input.value = ''; setQuery(''); input.focus(); } }, icon('close', 16));
    clear.hidden = true;
    const controls = el('div', { class: 'controls tcontrols' });
    const notice = el('p', { class: 'notice', role: 'status' });
    notice.hidden = true;
    const found = el('p', { class: 'found', role: 'status' });
    const list = el('div', { class: 'list' });
    const panel = el('div', { class: 'pane teachers', id: 'op-teachers', role: 'tabpanel' },
      el('label', { class: 'search' }, icon('search', 18), input, clear), controls, notice, found, list);
    panel.hidden = true;

    const searching = () => query.text.trim() !== '' || query.filter !== 'all' || query.subject !== '';
    const fresh = () => (seenReady ? T.newOnes(items, seen) : []);
    const summary = () => {
      if ((status === 'loading' || status === 'idle') && !items.length) return 'Загружаю…';
      const n = fresh().length;
      return T.countTitle(items.length) + (n ? ` · ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'новое' : 'новых'}` : '');
    };

    function setQuery(text) { query.text = text; clear.hidden = !text; overrides = new Map(); menuOpen = false; render(true); }
    input.addEventListener('input', () => setQuery(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; setQuery(''); } });

    // ---------- Загрузка ----------
    async function readDisciplines() {
      const response = await pageFetch('/student/student', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const list = JSON.parse(doc.getElementById('forang').textContent).dises;
      if (!Array.isArray(list)) throw new Error('нет предметов');
      return list.filter((d) => d && d.id && d.name).map((d) => ({ id: String(d.id), name: String(d.name) }));
    }

    async function readSubject(d) {
      const messages = [];
      let total = Infinity;
      for (let page = 1; page <= 8 && messages.length < total; page++) {
        const response = await pageFetch(`/student/news/index?discipline_id=${encodeURIComponent(d.id)}${page > 1 ? `&page=${page}` : ''}`, { credentials: 'same-origin' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const rows = T.parseMessages(readRows(doc, location.href), d);
        const count = Number(/из\s*(\d+)/.exec(doc.querySelector('.list-view .summary, .summary')?.textContent || '')?.[1] || 0);
        total = count || rows.length;
        if (!rows.length) break;
        messages.push(...rows);
        if (!doc.querySelector('.pagination')) break;
      }
      return messages;
    }

    async function mapLimit(list, limit, fn) {
      const results = new Array(list.length);
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(limit, list.length) }, async () => {
        while (next < list.length) {
          const i = next++;
          try { results[i] = { ok: true, value: await fn(list[i]) }; } catch { results[i] = { ok: false }; }
        }
      }));
      return results;
    }

    async function load(force = false) {
      if (status === 'loading' || status === 'refreshing') return;
      const cached = T.unpack(await store.get('teachersCache'));
      if (cached && !items.length) {
        items = cached.items; disciplines = cached.disciplines; loadedAt = cached.at; status = 'ready';
        await settleSeen();
        changed();
        render();
      }
      if (!force && cached && Date.now() - cached.at < TTL) return;
      status = items.length ? 'refreshing' : 'loading';
      render();
      try {
        const list = await readDisciplines();
        const results = await mapLimit(list, 3, readSubject);
        const okCount = results.filter((r) => r.ok).length;
        // Ни один предмет не открылся — сеть или формат: остаётся прежнее.
        if (!okCount && list.length) throw new Error('ничего не загрузилось');
        failed = results.length - okCount;
        const fetched = T.combine(results.filter((r) => r.ok).map((r) => r.value));
        // Предмет, который не открылся сейчас, не должен пропасть из списка: берутся прежние его сообщения.
        const lost = new Set(list.filter((_, i) => !results[i].ok).map((d) => d.id));
        const keep = items.filter((it) => lost.has(it.subjectId));
        items = T.combine([fetched, keep]);
        disciplines = list;
        loadedAt = Date.now();
        status = 'ready';
        await store.set('teachersCache', T.pack(items, disciplines));
        await settleSeen();
      } catch (error) {
        status = items.length ? 'ready' : 'failed';
        failed = 0;
        console.warn('[Orioks Plus] сообщения преподавателей не загрузились:', error);
      }
      changed();
      render();
    }

    async function settleSeen() {
      if (seenReady) return;
      const next = T.nextSeen(await store.get('teachersSeen'), items);
      seen = next.seen;
      seenReady = true;
      if (next.baseline && items.length) await store.set('teachersSeen', T.packSeen(seen, items));
    }

    let saving = 0;
    function markSeen(id) {
      if (seen.has(id)) return;
      seen.add(id);
      clearTimeout(saving);
      saving = setTimeout(() => store.set('teachersSeen', T.packSeen(seen, items)), 300);
      changed();
    }

    const changed = () => ctx.onChange?.();

    // ---------- Отрисовка ----------
    const shortDate = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + (d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`);
    const longDate = (d, text) => text || d.toLocaleString('ru-RU');
    const mark = (text) => N.highlight(text, query.text).map((p) => (p.hit ? el('mark', {}, p.text) : p.text));
    const meta = (name, text, cls) => el('span', { class: 'm ' + cls, title: { subject: 'Предмет', user: 'Автор', calendar: 'Дата публикации', chat: 'Комментарии' }[name] }, icon(name, 16), el('span', {}, text));

    function bodyNode(it) {
      return el('div', { class: 'tbody' },
        it.body.length
          ? it.body.map((parts) => el('p', {}, parts.map((p) => (p.href
            ? el('a', { href: p.href, target: '_blank', rel: 'noopener noreferrer', class: 'ext' }, mark(p.text))
            : mark(p.text)))))
          : el('p', { class: 'muted' }, 'Текст сообщения пустой. Полная версия на сайте.'),
        el('div', { class: 'tfoot' },
          el('a', { class: 'site', href: it.url, target: '_blank', rel: 'noopener' }, icon('external', 15), el('span', {}, 'Открыть на сайте')),
          el('span', { class: 'muted' }, `Опубликовано ${longDate(it.date, it.dateText)}` + (it.edited ? ` · изменено ${longDate(it.edited, it.editedText)}` : ''))));
    }

    function row(it) {
      const isOpen = opened.has(it.id);
      const isNew = seenReady && !seen.has(it.id);
      const head = el('button', {
        type: 'button', class: 'thead', 'aria-expanded': String(isOpen),
        onclick: () => {
          if (opened.has(it.id)) opened.delete(it.id); else { opened.add(it.id); markSeen(it.id); }
          render(false, it.id);
        },
      },
      icon('chevron', 16),
      meta('subject', '', 'subj'),
      el('span', { class: 'ttitle' }, isNew && el('span', { class: 'sr' }, 'Новое. '), mark(it.title)),
      meta('user', it.author || '—', 'who'), meta('calendar', shortDate(it.date), 'when'), meta('chat', String(it.comments), 'cm'));
      // Название предмета с подсветкой: ставится после, чтобы не раздувать meta().
      head.querySelector('.subj span').replaceChildren(...mark(it.subject));
      head.querySelector('.who span').replaceChildren(...mark(it.author || '—'));
      return el('div', { class: 'trow' + (isNew ? ' unread' : '') + (isOpen ? ' open' : ''), 'data-id': it.id }, head, isOpen && bodyNode(it));
    }

    const walk = (nodes, fn) => nodes.forEach((n) => { fn(n); if (n.children) walk(n.children, fn); });
    const totals = new Map();
    function node(n, depth, open) {
      const isOpen = overrides.has(n.key) ? overrides.get(n.key) : searching() || open.has(n.key);
      const total = totals.get(n.key) ?? n.count;
      const size = n.count === total ? (depth === 2 ? String(n.count) : T.countTitle(n.count)) : `${n.count} из ${total}`;
      const head = el('button', {
        type: 'button', class: 'gh d' + depth, 'aria-expanded': String(isOpen),
        onclick: () => { overrides.set(n.key, !isOpen); render(false, '', n.key); },
      }, icon('chevron', 16), el('span', { class: 'name' }, n.title), el('span', { class: 'meta' }, [n.note, n.range, size].filter(Boolean).join(' · ')));
      let body = null;
      if (isOpen) body = n.children ? n.children.map((c) => node(c, depth + 1, open)) : el('div', { class: 'tlist' }, n.items.map(row));
      return el('div', { class: 'node', 'data-key': n.key }, head, body);
    }

    const chip = (label, pressed, onClick, extra = {}) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed), onclick: onClick, ...extra }, label);

    function subjectControl() {
      const { withMessages, empty } = T.subjects(items, disciplines);
      const chosen = withMessages.find((s) => s.id === query.subject);
      const label = chosen ? chosen.name : 'Предмет: все';
      const button = el('button', {
        type: 'button', class: 'chip subjectchip', 'aria-haspopup': 'listbox', 'aria-expanded': String(menuOpen),
        'aria-pressed': String(Boolean(chosen)), onclick: (e) => { e.stopPropagation(); menuOpen = !menuOpen; render(false); },
      }, icon('subject', 16), el('span', { class: 'lbl' }, label), icon('chevron', 14));
      const wrap = el('div', { class: 'menuwrap' }, button);
      if (menuOpen) {
        const choose = (id) => { query.subject = id; menuOpen = false; overrides = new Map(); render(true); };
        const option = (name, count, id) => el('button', { type: 'button', role: 'option', class: 'opt', 'aria-selected': String(query.subject === id), onclick: () => choose(id) },
          el('span', { class: 'n' }, name), el('span', { class: 'c' }, String(count)));
        wrap.append(
          el('div', { class: 'scrim', onclick: () => { menuOpen = false; render(false); } }),
          el('div', { class: 'menu', role: 'listbox', 'aria-label': 'Предмет' },
            el('div', { class: 'mtitle' }, 'Предмет'),
            option('Все предметы', items.length, ''), withMessages.map((s) => option(s.name, s.count, s.id)),
            empty > 0 && el('div', { class: 'mnote' }, `Ещё ${T.subjectsTitle(empty)} без сообщений`)));
      }
      return wrap;
    }

    function render(swap = false, focusId = '', focusKey = '') {
      const mode = ui.group === 'courses' && ctx.starts().length ? 'courses' : 'months';
      const tree = (source) => (mode === 'courses' ? N.byCourses(source, ctx.starts()) : N.byMonths(source));
      const full = tree(items);
      totals.clear();
      walk(full, (n) => totals.set(n.key, n.count));
      const chosen = T.select(items, { query: query.text, filter: query.filter, subjectId: query.subject, seen });
      const shown = searching() ? tree(chosen) : full;
      const open = N.defaultOpen(shown, mode);

      const wasFocused = ctx.shadow.activeElement;
      const keepMenu = wasFocused?.classList?.contains('subjectchip');

      notice.hidden = status !== 'failed' && !(failed && status === 'ready');
      notice.replaceChildren(...(status === 'failed'
        ? ['Не удалось загрузить сообщения преподавателей. Проверьте соединение и попробуйте ещё раз. ', el('button', { type: 'button', class: 'inline', onclick: () => load(true) }, 'Повторить')]
        : failed ? [`Не все предметы загрузились (${failed}). Показано то, что удалось получить. `, el('button', { type: 'button', class: 'inline', onclick: () => load(true) }, 'Повторить')] : []));

      const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Группировка' },
        el('button', { type: 'button', 'aria-pressed': String(ui.group === 'months'), onclick: () => ctx.setGroup('months') }, 'Месяцы'),
        el('button', { type: 'button', 'aria-pressed': String(ui.group === 'courses'), onclick: () => ctx.setGroup('courses') }, 'Семестры'));
      const filters = el('div', { class: 'chips' },
        chip('Все', query.filter === 'all', () => { query.filter = 'all'; overrides = new Map(); render(true); }),
        seenReady && chip('Только новые', query.filter === 'new', () => { query.filter = 'new'; overrides = new Map(); render(true); }),
        subjectControl());
      const refresh = el('button', { type: 'button', class: 'chip refresh', disabled: status === 'loading' || status === 'refreshing', title: loadedAt ? `Обновлено ${new Date(loadedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : '', onclick: () => load(true) },
        status === 'refreshing' || status === 'loading' ? 'Обновляю…' : 'Обновить');
      filters.append(refresh);
      controls.replaceChildren(seg, filters);
      if (keepMenu) controls.querySelector('.subjectchip')?.focus({ preventScroll: true });

      found.hidden = !searching() || status === 'loading' || status === 'idle';
      found.textContent = searching() && chosen.length ? `Найдено ${chosen.length} из ${items.length}` : '';

      if ((status === 'loading' || status === 'idle') && !items.length) {
        list.replaceChildren(el('div', { class: 'empty' }, 'Загружаю сообщения преподавателей…'));
      } else if (status === 'failed' && !items.length) {
        list.replaceChildren();
      } else if (!items.length) {
        list.replaceChildren(el('div', { class: 'empty' }, 'Преподаватели пока ничего не писали в ваших предметах.'));
      } else if (searching() && !chosen.length) {
        list.replaceChildren(el('div', { class: 'empty' }, 'Ничего не найдено.',
          el('div', {}, el('button', { type: 'button', onclick: () => { input.value = ''; query.text = ''; query.filter = 'all'; query.subject = ''; clear.hidden = true; overrides = new Map(); render(true); } }, 'Сбросить поиск и отбор'))));
      } else {
        list.replaceChildren(...shown.map((g) => node(g, 0, open)));
      }
      if (swap) { list.classList.remove('swap'); void list.offsetWidth; list.classList.add('swap'); }
      if (focusId) ctx.shadow.querySelector(`#op-teachers [data-id="${CSS.escape(focusId)}"] > .thead`)?.focus({ preventScroll: true });
      if (focusKey) ctx.shadow.querySelector(`#op-teachers [data-key="${CSS.escape(focusKey)}"] > .gh`)?.focus({ preventScroll: true });
      changed();
    }

    // Меню предметов закрывается по Esc и щелчку мимо.
    ctx.shadow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen && !panel.hidden) { e.stopPropagation(); menuOpen = false; render(false); controls.querySelector('.subjectchip')?.focus({ preventScroll: true }); } });

    return {
      panel, input,
      summary,
      newCount: () => fresh().length,
      render,
      /** Фоновая загрузка при открытии страницы: нужна для числа на вкладке. */
      start() { if (!started) { started = true; load(false); } },
      show() { started = true; load(false); render(); },
    };
  }

  globalThis.OrioksPlusTeachers = Object.assign(globalThis.OrioksPlusTeachers || {}, { create, readBlocks, readRows });
})();
