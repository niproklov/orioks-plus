// Новое расписание поверх miet.ru/schedule. Показывается, только когда данные получены;
// старая страница остаётся под ним и возвращается, если выключить новое расписание в настройках.
(async () => {
  if (window.top !== window || !location.pathname.startsWith('/schedule') || document.getElementById('orioks-plus-schedule')) return;

  const C = globalThis.OrioksPlusCore;
  const Theme = globalThis.OrioksPlusTheme;
  const { store, getSettings, getSchedule, getGroups, el, dateTitle, stampTitle, lessonKind } = globalThis.OrioksPlus;

  let host;
  const unlock = () => { document.documentElement.style.overflow = ''; };
  try {
    if (!(await getSettings()).miet) return;

    const autoGroup = await store.get('autoGroup');
    const ownGroup = (await store.get('manualGroup')) || autoGroup;
    const fromHash = () => { try { return new URLSearchParams(location.hash.slice(1)).get('g'); } catch { return null; } };
    const ui = { mode: 'day', recent: [], ...(await store.get('mietUi')) };
    const saveUi = () => store.set('mietUi', ui);
    const state = { group: fromHash() || ui.group || ownGroup || null, entry: null, groups: null, loading: false, error: '', date: null, weekShift: null };
    const storedAnchor = await store.get('anchor');
    const study = await store.get('lastStudy');

    // Тип недели: miet.ru пишет его на странице; номер недели известен после захода в ОРИОКС.
    let pageText = '';
    function anchor() {
      const found = document.body.innerText.match(/[12]\s*-\s*й\s*(?:числитель|знаменатель)/i)?.[0];
      if (found) pageText = found;
      const parsed = C.parseCycleText(pageText);
      const today = new Date();
      const stored = storedAnchor && C.weekInfo(today, storedAnchor);
      if (stored && (!parsed || parsed.cycle === stored.cycle || today.getDay() === 0)) return storedAnchor;
      return parsed ? C.makeAnchor(parsed, today) : null;
    }

    host = el('div', { id: 'orioks-plus-schedule' });
    const shadow = host.attachShadow({ mode: 'open' });
    const page = el('div', { class: 'page' });
    shadow.append(el('style', {}, globalThis.OrioksPlusMietCss), page);

    async function choose(name, force = false) {
      state.group = name;
      state.loading = true;
      state.error = '';
      if (state.entry?.name !== name) state.entry = null;
      render();
      const entry = await getSchedule(name, force);
      if (name !== state.group) return;
      state.loading = false;
      if (entry) {
        state.entry = { ...entry, name };
        ui.group = name;
        ui.recent = [name, ...ui.recent.filter((g) => g !== name)].slice(0, 4);
        saveUi();
        history.replaceState(history.state, '', '#g=' + encodeURIComponent(name));
      } else state.error = `Не удалось получить расписание группы ${name}.`;
      render();
    }

    const button = (text, onclick, extra = {}) => el('button', { type: 'button', class: 'btn', onclick, ...extra }, text);

    function header() {
      const input = el('input', { type: 'search', list: 'groups', placeholder: 'Другая группа', 'aria-label': 'Группа', autocomplete: 'off' });
      input.onchange = () => {
        const typed = input.value.trim().toLowerCase();
        const match = (state.groups || []).find((g) => g.toLowerCase() === typed);
        if (match) { state.date = null; state.weekShift = null; choose(match); }
      };
      const chips = [...new Set([ownGroup, ...ui.recent].filter(Boolean))].filter((g) => g !== state.group).slice(0, 4);
      return el('header', {},
        el('h1', {}, state.group ? `Расписание ${state.group}` : 'Расписание МИЭТ'),
        input, el('datalist', { id: 'groups' }, (state.groups || []).map((g) => el('option', { value: g }))),
        chips.map((g) => button(g === ownGroup ? `Моя: ${g}` : g, () => { state.date = null; state.weekShift = null; choose(g); })),
      );
    }

    function card(l, withTeacher = true) {
      const mine = state.group === ownGroup && study?.subjects.find((s) => s.name.toLowerCase() === l.name.toLowerCase());
      const status = l.status === 'now' ? `идёт, ещё ${C.duration(l.left)}` : l.status === 'next' ? `через ${C.duration(l.left)}` : '';
      return el('article', { class: `card ${lessonKind(l.type)}${l.status ? ' is-' + l.status : ''}` },
        el('div', { class: 'name' }, l.name),
        el('div', { class: 'meta' },
          l.type && el('span', { class: 'chip ' + lessonKind(l.type) }, l.type),
          l.room && el('span', { class: 'room' }, 'ауд. ' + l.room),
          withTeacher && l.teacherFull && el('span', {}, l.teacherFull),
          l.count > 1 && el('span', {}, `пар подряд: ${l.count}`),
          mine && el('span', { title: 'Баллы из ОРИОКС на ' + stampTitle(study.savedAt) }, `баллы: ${mine.total}`),
          status && el('b', {}, status)),
      );
    }

    // ---------- Сейчас и дальше ----------
    function hero(lessons, a, now) {
      const today = C.withStatus(C.dayLessons(lessons, now.getDay(), C.weekInfo(now, a).cycle), now);
      let main = today.find((l) => l.status === 'now') || today.find((l) => l.status === 'next') || today.find((l) => l.status === 'later');
      let date = now;
      if (!main) {
        const next = C.nextStudyDay(lessons, now, a);
        if (next) { date = next.date; main = next.list[0]; }
      }
      if (!main) return null;
      const isNow = main.status === 'now';
      const label = isNow ? `Сейчас идёт · осталось ${C.duration(main.left)}`
        : date === now ? `Следующая пара${main.left ? ` · через ${C.duration(main.left)}` : ' сегодня'}` : `Следующая пара · ${dateTitle(date)}`;
      const fact = (value, caption) => el('div', {}, el('b', {}, value), el('span', {}, caption));
      let bar = null;
      if (isNow) {
        const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
        const total = min(main.to) - min(main.from);
        const fill = el('i');
        fill.style.width = Math.round(((total - main.left) / total) * 100) + '%';
        bar = el('div', { class: 'progress', role: 'img', 'aria-label': `Пара закончится через ${C.duration(main.left)}` }, fill);
      }
      const rest = date === now ? today.filter((l) => l !== main && (l.status === 'later' || l.status === 'next')) : [];
      return el('div', { class: 'hero' },
        el('section', { class: 'box now' },
          el('div', { class: 'label' }, label),
          el('div', { class: 'big' }, main.name),
          el('div', { class: 'facts' }, fact(`${main.from}–${main.to}`, main.type || 'занятие'), fact(main.room || '—', 'аудитория'), fact(main.teacher || '—', 'преподаватель')),
          bar),
        el('section', { class: 'box' },
          el('h3', {}, rest.length ? 'Потом сегодня' : 'После этой пары'),
          rest.length ? rest.map((l) => el('p', {}, el('b', {}, l.from + ' '), `${l.name}, ауд. ${l.room}`))
            : el('p', { class: 'muted' }, date === now ? 'Сегодня больше ничего.' : 'Сегодня пар больше нет.')),
      );
    }

    // ---------- Виды ----------
    /** Пока неделя не выбрана вручную: текущая, а если в ней пар уже не осталось — следующая. */
    function weekDates(lessons, a) {
      const now = new Date();
      let shift = state.weekShift;
      if (shift === null) {
        const left = [0, 1, 2, 3, 4, 5, 6].some((i) => {
          const date = C.addDays(now, i);
          if (C.iso(C.mondayOf(date)) !== C.iso(C.mondayOf(now))) return false;
          const list = C.dayLessons(lessons, date.getDay(), C.weekInfo(date, a).cycle);
          return (i === 0 ? C.withStatus(list, now).filter((l) => l.status !== 'past') : list).length > 0;
        });
        shift = left ? 0 : 1;
      }
      const monday = C.addDays(C.mondayOf(now), shift * 7);
      return { monday, shift, info: C.weekInfo(monday, a) };
    }

    function weekNav({ monday, shift: current, info }) {
      const sunday = C.addDays(monday, 6);
      const short = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
      const go = (n) => { state.weekShift = n; state.date = null; render(); };
      return [
        el('div', { class: 'nav' },
          button('←', () => go(current - 1), { 'aria-label': 'Предыдущая неделя' }),
          el('b', {}, `${short(monday)} — ${short(sunday)}`),
          button('→', () => go(current + 1), { 'aria-label': 'Следующая неделя' }),
          el('span', { class: 'muted' }, [info.week != null && `${info.week} неделя`, C.CYCLE_NAMES[info.cycle]].filter(Boolean).join(', ')),
          button('Сегодня', () => go(null), { disabled: state.weekShift === null && !state.date })),
        info.week != null && (info.week < 1 || info.week > 18) && el('div', { class: 'warn' }, 'Это вне учебных недель семестра (сессия или каникулы): расписание может не действовать.'),
      ];
    }

    function dayView(lessons, a, now) {
      const week = weekDates(lessons, a);
      const { monday, info } = week;
      const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const date = C.addDays(monday, i);
        return { date, list: C.dayLessons(lessons, date.getDay(), info.cycle) };
      }).filter((d, i) => i < 6 || d.list.length);
      const todayIso = C.iso(now);
      const todayDone = !days.some((d) => C.iso(d.date) === todayIso && C.withStatus(d.list, now).some((l) => l.status !== 'past'));
      // По умолчанию: сегодня, а если пары закончились — следующий учебный день этой недели.
      const selected = days.find((d) => C.iso(d.date) === state.date)
        || (week.shift === 0 && days.find((d) => C.iso(d.date) >= todayIso && d.list.length && !(todayDone && C.iso(d.date) === todayIso)))
        || days.find((d) => d.list.length) || days[0];
      const list = C.iso(selected.date) === todayIso ? C.withStatus(selected.list, now) : selected.list;
      const line = [];
      const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      let end = null;
      for (const l of list) {
        // Перерыв от 40 минут показывается как окно.
        if (end !== null && min(l.from) - end >= 40) line.push(el('div', { class: 'line' }, el('div', { class: 'gap' }, `Перерыв ${C.duration(min(l.from) - end)}`)));
        line.push(el('div', { class: 'line' }, el('div', { class: 'time' }, el('b', {}, l.from), el('span', {}, l.to)), card(l)));
        end = Math.max(end ?? 0, min(l.to));
      }
      return [
        weekNav(week),
        el('div', { class: 'days' }, days.map((d) => el('button', {
          type: 'button', class: 'day' + (C.iso(d.date) === todayIso ? ' today' : ''), 'aria-pressed': String(d === selected),
          onclick: () => { state.date = C.iso(d.date); render(); },
        }, el('b', {}, `${d.date.toLocaleDateString('ru-RU', { weekday: 'short' })}, ${d.date.getDate()}`),
        el('span', {}, d.list.length ? `${d.list[0].from}–${d.list.reduce((m, l) => (l.to > m ? l.to : m), '')}` : 'пар нет')))),
        el('h2', {}, dateTitle(selected.date)),
        line.length ? line : el('div', { class: 'box muted' }, 'В этот день пар нет.'),
      ];
    }

    function weekView(lessons, a, now) {
      const week = weekDates(lessons, a);
      const { monday, info } = week;
      const columns = [];
      for (let i = 0; i < 7; i++) {
        const date = C.addDays(monday, i);
        let list = C.dayLessons(lessons, date.getDay(), info.cycle);
        if (!list.length && i === 6) continue;
        const isToday = C.iso(date) === C.iso(now);
        if (isToday) list = C.withStatus(list, now);
        columns.push(el('section', {}, el('h3', { class: isToday ? 'today' : '' }, dateTitle(date) + (isToday ? ' — сегодня' : '')),
          list.length ? list.map((l) => el('div', {}, el('p', { class: 'small muted' }, `${l.from}–${l.to}`), card(l, false))) : el('p', { class: 'muted' }, 'Пар нет')));
      }
      return [weekNav(week), el('div', { class: 'week' }, columns)];
    }

    function subjectsView(lessons, a, now) {
      const names = [...new Set(lessons.map((l) => l.name))].sort((x, y) => x.localeCompare(y, 'ru'));
      // Ближайшие занятия каждого предмета в пределах четырёх недель.
      const next = new Map();
      for (let i = 0; i < 28; i++) {
        const date = C.addDays(now, i);
        let list = C.dayLessons(lessons, date.getDay(), C.weekInfo(date, a).cycle);
        if (i === 0) list = C.withStatus(list, now).filter((l) => l.status !== 'past');
        for (const l of list) if (!next.has(l.name)) next.set(l.name, { date, l });
      }
      return el('div', { class: 'subjects' }, names.map((name) => {
        const all = lessons.filter((l) => l.name === name);
        const n = next.get(name);
        const types = [...new Set(all.map((l) => l.type))];
        return el('section', { class: 'box' }, el('h2', {}, name),
          n ? el('p', {}, el('b', {}, 'Ближайшее: '), `${dateTitle(n.date)}, ${n.l.from}, ауд. ${n.l.room}${n.l.type ? ` (${n.l.type})` : ''}`) : el('p', { class: 'muted' }, 'В ближайшие четыре недели занятий нет.'),
          el('dl', {}, types.map((type) => [
            el('dt', {}, el('span', { class: 'chip ' + lessonKind(type) }, type || '—')),
            el('dd', {}, [...new Set(all.filter((l) => l.type === type).map((l) => l.teacherFull))].filter(Boolean).join(', ')),
          ])));
      }));
    }

    function download(lessons, a) {
      // data-ссылка скачивается одинаково в Chrome и Firefox.
      const href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(C.toIcs(lessons, state.group, a, new Date()));
      const link = el('a', { href, download: `raspisanie-${state.group}.ics` });
      document.body.append(link);
      link.click();
      link.remove();
    }

    function render() {
      document.documentElement.style.overflow = 'hidden';
      page.classList.toggle('anim', Theme.settings().anim);

      const scroll = page.scrollTop;
      const focused = shadow.activeElement?.textContent;
      const wrap = el('div', { class: 'wrap' }, header());
      const now = new Date();
      const a = anchor();
      if (state.error) wrap.append(el('div', { class: 'warn' }, state.error));
      if (!state.group) wrap.append(el('div', { class: 'box' }, 'Начните вводить название своей группы в поле сверху. Группа запомнится.'));
      else if (!state.entry) wrap.append(el('div', { class: 'box muted' }, state.loading ? 'Загружаю расписание…' : 'Расписания пока нет.'));
      else if (!state.entry.schedule.lessons.length) wrap.append(el('div', { class: 'box' }, `Для группы ${state.group} пар не найдено.`));
      else if (!a) wrap.append(el('div', { class: 'box' }, 'Не удалось определить тип текущей недели. Зайдите один раз в ОРИОКС или выключите новое расписание в настройках Orioks Plus.'));
      else {
        const { lessons, semester } = state.entry.schedule;
        if (state.entry.stale) wrap.append(el('div', { class: 'warn' }, 'Нет связи, показана сохранённая копия от ' + stampTitle(state.entry.fetchedAt)));
        const view = { day: dayView, week: weekView, subjects: subjectsView }[ui.mode] || dayView;
        wrap.append(...[
          hero(lessons, a, now),
          el('div', { class: 'nav' },
            el('div', { class: 'seg', role: 'group' }, [['day', 'День'], ['week', 'Неделя'], ['subjects', 'Предметы']].map(([id, text]) =>
              el('button', { type: 'button', 'aria-pressed': String(ui.mode === id), onclick: () => { ui.mode = id; saveUi(); render(); } }, text))),
            el('span', { class: 'grow' }),
            button('В календарь (.ics, 4 недели)', () => download(lessons, a)),
            button('Обновить', () => choose(state.group, true), { disabled: state.loading })),
          view(lessons, a, now),
          el('footer', {}, `${semester}. Обновлено ${stampTitle(state.entry.fetchedAt)}.`),
        ].flat(2).filter(Boolean));
      }
      page.replaceChildren(wrap);
      page.scrollTop = scroll;
      if (focused) [...page.querySelectorAll('button')].find((b) => b.textContent === focused)?.focus({ preventScroll: true });
    }

    // Сначала данные, потом новый вид: если miet.ru не отвечает и копии нет, остаётся старая страница.
    state.groups = await getGroups();
    if (!state.groups) return;
    if (state.group && !state.groups.includes(state.group)) state.group = null;
    if (state.group) {
      const entry = await getSchedule(state.group);
      if (!entry) return;
      state.entry = { ...entry, name: state.group };
      ui.group = state.group;
    }
    document.body.append(host);
    Theme.onChange(() => render());
    render();
    // miet.ru дорисовывает тип недели чуть позже самой страницы.
    if (!anchor()) setTimeout(render, 2500);
    addEventListener('hashchange', () => { const g = fromHash(); if (g && g !== state.group && state.groups.includes(g)) choose(g); });
    setInterval(() => {
      if (!document.hidden && shadow.activeElement?.tagName !== 'INPUT') render();
    }, 30000);
  } catch (error) {
    host?.remove();
    unlock();
    console.warn('[Orioks Plus] новое расписание отключено:', error);
  }
})();
