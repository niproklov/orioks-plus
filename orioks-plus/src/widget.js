// Окно расписания справа внизу. Страницу сайта не меняет: всё в отдельном Shadow DOM.
(async () => {
  if (window.top !== window || document.getElementById('orioks-plus-root')) return;

  const C = globalThis.OrioksPlusCore;
  const Theme = globalThis.OrioksPlusTheme;
  const { API, TTL, INDEX_TTL, store, request, readCache, fetchSchedule, buildTeacherIndex, readTeacherIndex, syncOrioksPage, findAutoGroup, el, dateTitle, lessonKind, stampTitle } = globalThis.OrioksPlus;
  const SHORT = ['1 числ', '1 знам', '2 числ', '2 знам'];

  const state = {
    ui: { open: false, tab: 'today', ...(await store.get('ui')) },
    autoGroup: await store.get('autoGroup'),
    manualGroup: await store.get('manualGroup'),
    anchor: await store.get('anchor'),
    schedule: null, fetchedAt: 0, loading: false, error: '', groupsError: '',
    weekCycle: null, settings: false, groups: null,
    // Вид окна: расписание группы, поиск преподавателя или расписание найденного преподавателя.
    view: 'schedule', query: '', teacher: null,
    index: null, partial: null, progress: null, indexJob: null, indexError: '',
  };
  let searchUi = null, settingsUi = null;
  const group = () => state.manualGroup || state.autoGroup;

  // ---------- Данные из ОРИОКС ----------
  async function readPage() {
    await syncOrioksPage();
    state.autoGroup = await store.get('autoGroup');
    state.anchor = await store.get('anchor');
  }

  async function findGroup() {
    if (!group()) state.autoGroup = await findAutoGroup();
  }

  // ---------- Расписание с miet.ru ----------
  async function load(force = false) {
    const name = group();
    if (!name) return;
    const cached = await readCache(name);
    if (name !== group()) return;
    state.schedule = cached?.schedule || null;
    state.fetchedAt = cached?.fetchedAt || 0;
    state.error = '';
    if (!force && cached && Date.now() - cached.fetchedAt < TTL) return render();

    state.loading = true;
    render();
    try {
      const entry = await fetchSchedule(name);
      if (name !== group()) return;
      state.schedule = entry.schedule;
      state.fetchedAt = entry.fetchedAt;
    } catch {
      if (name !== group()) return;
      state.error = state.schedule
        ? 'Не удалось обновить расписание, показана сохранённая копия.'
        : 'Не удалось получить расписание с miet.ru.';
    }
    state.loading = false;
    render();
  }

  // ---------- Интерфейс ----------
  const host = el('div', { id: 'orioks-plus-root' });
  const shadow = host.attachShadow({ mode: 'open' });
  const root = el('div', { class: 'root' });

  const title = el('b');
  const subtitle = el('span');
  const body = el('main');
  const controls = el('div');
  const updated = el('span');
  const iconButton = (label, text, onclick) => el('button', { class: 'icon', type: 'button', title: label, 'aria-label': label, onclick }, text);

  const searchButton = iconButton('Поиск преподавателя', globalThis.OrioksPlusIcons.icon('search', 18), () => setView(state.view === 'schedule' ? 'search' : 'schedule'));
  const fullLink = el('a', { href: API + '/', target: '_blank', rel: 'noopener' }, 'Полное расписание');

  const panel = el('section', { class: 'panel', role: 'dialog', 'aria-label': 'Расписание', id: 'panel' },
    el('header', {},
      el('div', { class: 'title' }, title, subtitle),
      searchButton,
      iconButton('Обновить', '↻', () => (state.view === 'schedule' ? load(true) : ensureIndex(true))),
      iconButton('Выбрать группу', '⚙', openSettings),
      iconButton('Свернуть', '✕', () => setOpen(false)),
    ),
    controls,
    body,
    el('footer', {}, updated, fullLink),
  );

  const openButton = el('button', { class: 'fab', type: 'button', title: 'Расписание', 'aria-label': 'Расписание', 'aria-controls': 'panel', onclick: () => setOpen(!state.ui.open) }, globalThis.OrioksPlusIcons.icon('calendar', 24));
  root.append(panel, openButton);
  shadow.append(el('style', {}, globalThis.OrioksPlusWidgetCss), root);

  function saveUi() { store.set('ui', state.ui); }

  function setOpen(open) {
    state.ui.open = open;
    state.settings = false;
    saveUi();
    render();
    if (open) refreshIfNeeded();
    else openButton.focus();
  }

  async function refreshIfNeeded() {
    await findGroup();
    if (!group()) return openSettings();
    if (!state.loading && (!state.schedule || Date.now() - state.fetchedAt >= TTL)) await load();
    else render();
  }

  async function openSettings() {
    if (!state.index) state.index = C.prepareIndex(await readTeacherIndex());
    state.settings = true;
    state.groupsError = '';
    render();
    if (state.groups) return;
    try {
      const list = await request('/groups');
      if (Array.isArray(list)) state.groups = list.filter((g) => typeof g === 'string').sort((a, b) => a.localeCompare(b, 'ru'));
    } catch { state.groupsError = 'Не удалось получить список групп. Нажмите ⚙ ещё раз.'; }
    render();
  }

  async function chooseGroup(value) {
    state.manualGroup = value || null;
    await store.set('manualGroup', state.manualGroup);
    state.settings = false;
    state.schedule = null;
    state.loading = false;
    await findGroup();
    if (group()) await load(); else render();
  }

  // ---------- Поиск преподавателя ----------
  function setView(view) {
    state.view = view;
    state.settings = false;
    searchUi = null;
    if (view === 'schedule') state.teacher = null;
    state.weekCycle = null;
    render();
    body.scrollTop = 0;
    if (view === 'search') ensureIndex();
  }

  /** Индекс берётся из памяти расширения; если его нет или он старше недели, он скачивается заново. */
  async function ensureIndex(force = false) {
    if (!state.index) state.index = C.prepareIndex(await readTeacherIndex());
    const stale = !state.index || Date.now() - state.index.builtAt >= INDEX_TTL;
    if ((force || stale) && !state.indexJob) startIndexBuild();
    refreshSearch();
  }

  function startIndexBuild() {
    state.indexError = '';
    state.progress = { done: 0, total: 0 };
    let partialAt = 0;
    state.indexJob = buildTeacherIndex((p) => {
      state.progress = { done: p.done, total: p.total };
      refreshSettings();
      // Пока полного индекса нет, поиск работает по уже загруженным группам.
      if (!state.index && p.done - partialAt >= 25) { partialAt = p.done; state.partial = C.prepareIndex(C.buildIndex(p.entries)); }
      refreshSearch();
    }).then((raw) => { state.index = C.prepareIndex(raw); state.partial = null; })
      .catch(() => {
        state.indexError = state.index ? 'Не удалось обновить расписание преподавателей, показана сохранённая копия.'
          : 'Не удалось загрузить расписание групп с miet.ru. Нажмите ↻, чтобы повторить.';
      })
      .finally(() => { state.indexJob = null; state.progress = null; refreshSearch(); refreshSettings(); updateFooter(); });
  }

  function openTeacher(teacher) {
    state.teacher = { n: teacher.n, s: teacher.s, lessons: C.teacherLessons(teacher) };
    state.view = 'teacher';
    state.weekCycle = null;
    searchUi = null;
    render();
    body.scrollTop = 0;
  }

  function refreshSearch() {
    if (state.view !== 'search' || !searchUi?.input.isConnected) return;
    const { input, status, results } = searchUi;
    const index = state.index || state.partial;
    const building = state.progress;

    status.replaceChildren();
    if (building) {
      status.append(building.total ? el('p', { class: 'note' }, `Загружаю расписание групп: ${building.done} из ${building.total}`) : note('Загружаю список групп…'));
      if (building.total) status.append(el('progress', { max: building.total, value: building.done, 'aria-label': 'Загрузка расписания групп' }));
      if (!state.index) status.append(note('Совпадения только среди уже загруженных групп, список может быть неполным.', true));
    } else if (state.index) {
      const missed = state.index.failed ? `, не загрузились: ${state.index.failed}` : '';
      status.append(el('p', { class: 'note small' }, `Групп: ${state.index.groups}${missed} · обновлено ${stampTitle(state.index.builtAt)}`));
    }
    if (state.indexError) status.append(note(state.indexError, true));

    results.replaceChildren();
    const query = input.value.trim();
    if (!query) { results.append(note('Введите фамилию преподавателя. Достаточно начала: «иван».')); return; }
    if (!index) return;
    const { items, more } = C.searchTeachers(index, query);
    if (!items.length) { results.append(note(building ? 'Пока ничего не найдено, загрузка продолжается.' : 'Преподаватель не найден.')); return; }
    results.append(...items.map((t) => el('button', { class: 'result', type: 'button', onclick: () => openTeacher(t) }, t.n)));
    if (more) results.append(note('Показаны первые 30. Допишите имя или инициалы, чтобы сузить поиск.'));
  }

  function renderSearch() {
    const input = el('input', {
      type: 'search', class: 'query', placeholder: 'Фамилия преподавателя', 'aria-label': 'Фамилия преподавателя', autocomplete: 'off', spellcheck: 'false', value: state.query,
      oninput: () => { state.query = input.value; refreshSearch(); },
      onkeydown: (e) => {
        if (e.key !== 'Enter') return;
        const first = searchUi.results.querySelector('.result');
        if (first) first.click();
      },
    });
    searchUi = { input, status: el('div'), results: el('div', { class: 'results' }) };
    body.append(input, searchUi.status, searchUi.results);
    refreshSearch();
    input.focus();
  }

  function updateFooter() {
    const idx = state.view === 'schedule' ? null : state.index;
    if (state.view === 'schedule') updated.textContent = state.loading ? 'Обновляю…' : state.fetchedAt ? 'Обновлено ' + stampTitle(state.fetchedAt) : '';
    else updated.textContent = state.progress ? 'Обновляю…' : idx ? 'Обновлено ' + stampTitle(idx.builtAt) : '';
  }

  function card(lesson) {
    const kind = lessonKind(lesson.type);
    const badge = lesson.status === 'now' ? `Идёт, ещё ${C.duration(lesson.left)}`
      : lesson.status === 'next' ? `Начнётся через ${C.duration(lesson.left)}` : '';
    const pair = C.pairLabel(lesson);
    return el('article', { class: 'card ' + (lesson.status || '') + (pair ? ' paired' : '') },
      pair && el('div', { class: 'pair', title: lesson.count > 1 ? `${pair} пары` : `${pair} пара` }, pair),
      el('div', { class: 'time' }, el('b', {}, lesson.from), el('span', {}, lesson.to)),
      el('div', {},
        el('div', { class: 'name' }, lesson.name),
        el('div', { class: 'meta' },
          lesson.type && el('span', { class: 'chip ' + kind }, lesson.type),
          lesson.room && el('span', {}, 'ауд. ' + lesson.room),
          lesson.teacher && el('span', { title: lesson.teacherFull }, lesson.teacher),
          lesson.groups && el('span', {}, lesson.groups),
          lesson.count > 1 && el('span', {}, `пар подряд: ${lesson.count}`),
        ),
        badge && el('div', { class: 'badge' }, badge),
      ),
    );
  }

  const note = (text, warn) => el('p', { class: warn ? 'note warn' : 'note' }, text);

  function renderToday(lessons, now) {
    const info = C.weekInfo(now, state.anchor);
    const list = C.withStatus(C.dayLessons(lessons, now.getDay(), info.cycle), now);
    if (list.some((l) => l.status !== 'past')) return [el('h3', {}, dateTitle(now)), ...list.map(card)];

    const out = [note(list.length ? 'Сегодня пар больше нет.' : 'Сегодня пар нет.')];
    if (list.length) out.push(el('details', {}, el('summary', {}, 'Прошедшие пары сегодня'), ...list.map(card)));
    const next = C.nextStudyDay(lessons, now, state.anchor);
    if (next) out.push(el('h3', {}, 'Дальше: ' + dateTitle(next.date)), ...next.list.map(card));
    return out;
  }

  function renderTomorrow(lessons, now) {
    const date = C.addDays(now, 1);
    const list = C.dayLessons(lessons, date.getDay(), C.weekInfo(date, state.anchor).cycle);
    return [el('h3', {}, dateTitle(date)), ...(list.length ? list.map(card) : [note('Пар нет.')])];
  }

  function renderWeek(lessons, now) {
    const current = C.weekInfo(now, state.anchor)?.cycle;
    const cycle = state.weekCycle ?? current ?? 0;
    // Даты показываются для ближайшей календарной недели выбранного типа.
    const offset = current === undefined ? null : (cycle - current + 4) % 4;
    const monday = offset === null ? null : C.addDays(C.mondayOf(now), offset * 7);
    const out = [];
    for (let day = 1; day <= 7; day++) {
      const list = C.dayLessons(lessons, day % 7, cycle);
      if (!list.length) continue;
      const date = monday && C.addDays(monday, day - 1);
      const isToday = date && C.iso(date) === C.iso(now);
      out.push(el('h3', {}, date ? dateTitle(date) + (isToday ? ' — сегодня' : '') : C.DAY_NAMES[day % 7]));
      out.push(...(isToday ? C.withStatus(list, now) : list).map(card));
    }
    return out.length ? out : [note('На этой неделе пар нет.')];
  }

  function cycleControls(info) {
    const selected = state.weekCycle ?? info?.cycle ?? 0;
    return el('div', { class: 'cycles' }, ...SHORT.map((text, i) => el('button', {
      type: 'button', class: info?.cycle === i ? 'current' : '', title: C.CYCLE_NAMES[i], 'aria-pressed': String(selected === i),
      onclick: () => { state.weekCycle = i; render(); body.scrollTop = 0; },
    }, text)));
  }

  /** Заново загружает расписание группы и расписание всех преподавателей. */
  async function refreshAll() {
    if (state.loading || state.indexJob) return;
    await findGroup();
    const jobs = [ensureIndex(true)];
    if (group()) jobs.push(load(true));
    refreshSettings();
    await Promise.all(jobs);
    refreshSettings();
  }

  function refreshSettings() {
    if (!settingsUi?.status.isConnected) return;
    const { status, refresh } = settingsUi;
    const busy = state.loading || !!state.indexJob;
    const p = state.progress;
    refresh.disabled = busy;
    refresh.textContent = busy ? 'Обновляю…' : 'Обновить данные о расписании';
    status.textContent = [
      state.loading ? 'Группа: обновляю…' : state.fetchedAt && group() ? `Группа ${group()}: обновлено ${stampTitle(state.fetchedAt)}` : '',
      p ? (p.total ? `Преподаватели: загружено ${p.done} из ${p.total} групп` : 'Преподаватели: загружаю список групп…')
        : state.index ? `Преподаватели: обновлено ${stampTitle(state.index.builtAt)}` : 'Преподаватели: ещё не загружены',
      !busy && state.error,
      !busy && state.indexError,
    ].filter(Boolean).join('\n');
  }

  function renderSettings() {
    settingsUi = { status: el('p', { class: 'note small status' }), refresh: el('button', { class: 'action', type: 'button', onclick: refreshAll }) };
    queueMicrotask(refreshSettings);
    const select = el('select', { id: 'group', onchange: (e) => chooseGroup(e.target.value) },
      el('option', { value: '' }, state.autoGroup ? `Из ОРИОКС (${state.autoGroup})` : 'Из ОРИОКС (пока не найдена)'),
      ...(state.groups || []).map((g) => el('option', { value: g, selected: g === state.manualGroup }, g)),
    );
    return el('div', { class: 'settings' },
      el('label', { for: 'group' }, 'Группа'),
      select,
      !state.groups && note(state.groupsError || 'Загружаю список групп…'),
      el('label', {}, 'Данные расписания'),
      note('Расписание вашей группы и всех преподавателей загрузится с miet.ru заново.'),
      settingsUi.status,
      settingsUi.refresh,
      el('button', { class: 'action', type: 'button', onclick: () => { state.settings = false; render(); } }, 'Назад'),
    );
  }

  function render() {
    panel.hidden = !state.ui.open;
    openButton.setAttribute('aria-expanded', String(state.ui.open));
    if (!state.ui.open) return;

    const now = new Date();
    const info = C.weekInfo(now, state.anchor);
    const weekText = info ? `${info.week} неделя, ${C.CYCLE_NAMES[info.cycle]}` : 'Тип недели неизвестен';
    if (state.view === 'search') { title.textContent = 'Поиск преподавателя'; subtitle.textContent = 'по фамилии'; }
    else if (state.view === 'teacher' && state.teacher) { title.textContent = state.teacher.s; subtitle.textContent = state.teacher.n; }
    else { title.textContent = group() ? `Расписание ${group()}` : 'Расписание'; subtitle.textContent = weekText; }
    searchButton.setAttribute('aria-pressed', String(state.view !== 'schedule'));
    fullLink.hidden = state.view !== 'schedule';
    updateFooter();

    fullLink.href = group() ? `${API}/#g=${encodeURIComponent(group())}` : API + '/';
    if (state.view === 'search' && !state.settings && searchUi?.input.isConnected) { refreshSearch(); return; }
    const scroll = body.scrollTop;
    controls.replaceChildren();
    body.replaceChildren();
    if (state.settings) { searchUi = null; body.append(renderSettings()); return; }
    if (state.view === 'search') { renderSearch(); return; }
    if (state.view === 'teacher' && state.teacher) {
      controls.append(el('button', { class: 'back', type: 'button', onclick: () => setView('search') }, '← К результатам поиска'), cycleControls(info));
      body.append(...renderWeek(state.teacher.lessons, now));
      body.scrollTop = scroll;
      return;
    }

    const tab = info ? state.ui.tab : 'week';
    const tabs = el('div', { class: 'tabs' }, ...[['today', 'Сегодня'], ['tomorrow', 'Завтра'], ['week', 'Неделя']].map(([id, text]) =>
      el('button', {
        type: 'button', 'data-tab': id, 'aria-pressed': String(tab === id), disabled: !info && id !== 'week',
        onclick: () => { state.ui.tab = id; state.weekCycle = null; saveUi(); body.scrollTop = 0; render(); },
      }, text)));
    controls.append(tabs);
    if (tab === 'week') controls.append(cycleControls(info));

    if (!group()) { body.append(note('Группа не определена. Нажмите ⚙ и выберите её.')); return; }
    if (state.error) body.append(note(state.error, true));
    if (!state.schedule) { if (state.loading) body.append(note('Загружаю расписание…')); return; }
    const lessons = state.schedule.lessons;
    if (!lessons.length) { body.append(note(`Для группы ${group()} пар не найдено.`)); return; }
    const view = { today: renderToday, tomorrow: renderTomorrow, week: renderWeek }[tab] || renderToday;
    body.append(...view(lessons, now));
    body.scrollTop = scroll;
  }

  shadow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.ui.open) setOpen(false); });

  try {
    await readPage();
    Theme.onChange((settings) => root.classList.toggle('anim', settings.anim));
    document.body.append(host);
    render();
    if (state.ui.open) await refreshIfNeeded();
    // На новом виде «Обучения» кнопки уходят в боковое поле страницы.
    const syncEdge = () => root.classList.toggle('edge', ['op-study', 'op-files'].some((c) => document.documentElement.classList.contains(c)));
    new MutationObserver(syncEdge).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    syncEdge();
    // Обратный отсчёт. Пока открыты настройки или прошедшие пары, окно не перерисовывается.
    setInterval(() => {
      if (state.ui.open && !state.settings && state.view !== 'search' && !document.hidden && !body.querySelector('details[open]')) render();
    }, 30000);
  } catch (error) {
    host.remove();
    console.warn('[Orioks Plus] окно расписания отключено:', error);
  }
})();
