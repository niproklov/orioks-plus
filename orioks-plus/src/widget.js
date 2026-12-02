// Окно расписания справа внизу. Страницу сайта не меняет: всё в отдельном Shadow DOM.
(async () => {
  if (window.top !== window || document.getElementById('orioks-plus-root')) return;

  const C = globalThis.OrioksPlusCore;
  const Theme = globalThis.OrioksPlusTheme;
  const { API, TTL, store, request, readCache, fetchSchedule, syncOrioksPage, findAutoGroup, el, dateTitle, lessonKind, stampTitle } = globalThis.OrioksPlus;
  const SHORT = ['1 числ', '1 знам', '2 числ', '2 знам'];

  const state = {
    ui: { open: false, tab: 'today', ...(await store.get('ui')) },
    autoGroup: await store.get('autoGroup'),
    manualGroup: await store.get('manualGroup'),
    anchor: await store.get('anchor'),
    schedule: null, fetchedAt: 0, loading: false, error: '', groupsError: '',
    weekCycle: null, settings: false, groups: null,
  };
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

  const fullLink = el('a', { href: API + '/', target: '_blank', rel: 'noopener' }, 'Полное расписание');

  const panel = el('section', { class: 'panel', role: 'dialog', 'aria-label': 'Расписание', id: 'panel' },
    el('header', {},
      el('div', { class: 'title' }, title, subtitle),
      iconButton('Обновить', '↻', () => load(true)),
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

  function card(lesson) {
    const kind = lessonKind(lesson.type);
    const badge = lesson.status === 'now' ? `Идёт, ещё ${C.duration(lesson.left)}`
      : lesson.status === 'next' ? `Начнётся через ${C.duration(lesson.left)}` : '';
    return el('article', { class: 'card ' + (lesson.status || '') },
      el('div', { class: 'time' }, el('b', {}, lesson.from), el('span', {}, lesson.to)),
      el('div', {},
        el('div', { class: 'name' }, lesson.name),
        el('div', { class: 'meta' },
          lesson.type && el('span', { class: 'chip ' + kind }, lesson.type),
          lesson.room && el('span', {}, 'ауд. ' + lesson.room),
          lesson.teacher && el('span', { title: lesson.teacherFull }, lesson.teacher),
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

  function renderSettings() {
    const select = el('select', { id: 'group', onchange: (e) => chooseGroup(e.target.value) },
      el('option', { value: '' }, state.autoGroup ? `Из ОРИОКС (${state.autoGroup})` : 'Из ОРИОКС (пока не найдена)'),
      ...(state.groups || []).map((g) => el('option', { value: g, selected: g === state.manualGroup }, g)),
    );
    return el('div', { class: 'settings' },
      el('label', { for: 'group' }, 'Группа'),
      select,
      !state.groups && note(state.groupsError || 'Загружаю список групп…'),
      el('button', { class: 'action', type: 'button', onclick: () => { state.settings = false; render(); } }, 'Назад'),
    );
  }

  function render() {
    panel.hidden = !state.ui.open;
    openButton.setAttribute('aria-expanded', String(state.ui.open));
    if (!state.ui.open) return;

    const now = new Date();
    const info = C.weekInfo(now, state.anchor);
    title.textContent = group() ? `Расписание ${group()}` : 'Расписание';
    subtitle.textContent = info ? `${info.week} неделя, ${C.CYCLE_NAMES[info.cycle]}` : 'Тип недели неизвестен';
    updated.textContent = state.loading ? 'Обновляю…'
      : state.fetchedAt ? 'Обновлено ' + stampTitle(state.fetchedAt) : '';

    fullLink.href = group() ? `${API}/#g=${encodeURIComponent(group())}` : API + '/';
    const scroll = body.scrollTop;
    controls.replaceChildren();
    body.replaceChildren();
    if (state.settings) { body.append(renderSettings()); return; }

    const tab = info ? state.ui.tab : 'week';
    const tabs = el('div', { class: 'tabs' }, ...[['today', 'Сегодня'], ['tomorrow', 'Завтра'], ['week', 'Неделя']].map(([id, text]) =>
      el('button', {
        type: 'button', 'data-tab': id, 'aria-pressed': String(tab === id), disabled: !info && id !== 'week',
        onclick: () => { state.ui.tab = id; state.weekCycle = null; saveUi(); body.scrollTop = 0; render(); },
      }, text)));
    controls.append(tabs);
    if (tab === 'week') {
      const selected = state.weekCycle ?? info?.cycle ?? 0;
      controls.append(el('div', { class: 'cycles' }, ...SHORT.map((text, i) => el('button', {
        type: 'button', class: info?.cycle === i ? 'current' : '', title: C.CYCLE_NAMES[i], 'aria-pressed': String(selected === i),
        onclick: () => { state.weekCycle = i; render(); body.scrollTop = 0; },
      }, text))));
    }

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
      if (state.ui.open && !state.settings && !document.hidden && !body.querySelector('details[open]')) render();
    }, 30000);
  } catch (error) {
    host.remove();
    console.warn('[Orioks Plus] окно расписания отключено:', error);
  }
})();
