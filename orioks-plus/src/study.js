// Новый вид «Обучения»: таблица по неделям и подробности предмета.
// Оригинал не удаляется: он скрывается, только когда новый вид уже нарисован,
// и возвращается, если новый вид выключить в настройках расширения.
(async () => {
  if (location.pathname !== '/student/student' || document.getElementById('orioks-plus-study')) return;

  const C = globalThis.OrioksPlusCore;
  const S = globalThis.OrioksPlusStudy;
  const Theme = globalThis.OrioksPlusTheme;
  const { store, getSettings, pageFetch, getSchedule, readWeek, syncOrioksPage, findAutoGroup, el, dateTitle, stampTitle } = globalThis.OrioksPlus;

  const dataNode = document.getElementById('forang');
  const original = dataNode?.parentElement?.querySelector(':scope > [ng-controller]');
  if (!dataNode || !original) return Theme.ready();

  const page = document.documentElement;
  let host;
  try {
    if (!(await getSettings()).study) return;
    await syncOrioksPage();
    const model = S.parseStudy(JSON.parse(dataNode.textContent), readWeek(document)?.week);
    if (!model) return; // формат данных изменился — остаётся сайт как есть
    // Даты начала семестров нужны разделу «Личные файлы».
    if (model.sems.some((s) => s.start)) await store.set('semesters', model.sems);

    // ---------- Изменения баллов и копия для окошка расширения ----------
    const key = 'snapshot:' + model.semesterId;
    const previous = await store.get(key);
    const fresh = S.diff(previous, model, Date.now());
    let changes = (await store.get('changes')) || [];
    if (fresh.length) { changes = [...fresh, ...changes].slice(0, 30); await store.set('changes', changes); }
    await store.set(key, S.snapshot(model));
    if (model.isCurrent) {
      await store.set('lastStudy', {
        savedAt: Date.now(), semester: model.semester,
        subjects: model.subjects.map((s) => ({ name: s.name, total: s.total, points: s.points, nowMax: s.nowMax, ahead: s.ahead })),
      });
    }
    // Изменения относятся к предметам открытого семестра.
    const ids = new Set(model.subjects.flatMap((s) => s.kms.map((k) => k.id)));

    const ui = { ...(await store.get('studyUi')) };
    const saveUi = () => store.set('studyUi', ui);
    const first = model.subjects.find((s) => s.id === ui.subject) || model.subjects.find((s) => s.nowKm) || model.subjects[0];
    const state = { subject: first?.id ?? null, week: null, km: null, pop: null, newsOpen: false, schedule: undefined };
    const remote = new Map(); // новости и консультации подгружаются по выбранному предмету
    const picked = () => model.subjects.find((s) => s.id === state.subject);

    host = el('div', { id: 'orioks-plus-study' });
    const shadow = host.attachShadow({ mode: 'open' });
    const root = el('div', { class: 'root' });
    shadow.append(el('style', {}, globalThis.OrioksPlusStudyCss), root);
    const top = el('div', { class: 'top' });
    const pop = el('div');
    const notices = el('div');
    const table = el('div', { class: 'table' });
    const panel = el('section', { class: 'panel', 'aria-label': 'Подробности предмета' });
    root.append(top, pop, notices, table, panel);

    const link = (href, label, extra = {}) => el('a', { href, target: '_blank', rel: 'noopener', ...extra }, label);
    const button = (label, onclick, extra = {}) => el('button', { type: 'button', onclick, ...extra }, label);

    // ---------- Верхняя строка ----------
    const account = document.querySelector('select[name="student_id"]');
    const accountId = () => account?.value || '';
    const openSemester = (semester, student) => location.assign(`/student/student?id_semester=${encodeURIComponent(semester)}&student_id=${encodeURIComponent(student)}`);

    function popButton(name, label) {
      return button(label, () => {
        state.pop = state.pop === name ? null : name;
        renderTop();
        shadow.querySelector(`[data-pop="${name}"]`)?.focus();
      }, { class: 'chip-btn', 'data-pop': name, 'aria-expanded': String(state.pop === name) });
    }

    function nextLessons() {
      const data = state.schedule;
      if (!model.isCurrent || !data) return null;
      const now = new Date();
      const info = C.weekInfo(now, data.anchor);
      if (!info) return null;
      const today = C.withStatus(C.dayLessons(data.lessons, now.getDay(), info.cycle), now).filter((l) => l.status !== 'past');
      if (today.length) return { date: now, today: true, list: today };
      const next = C.nextStudyDay(data.lessons, now, data.anchor);
      return next ? { date: next.date, today: false, list: next.list } : null;
    }

    function renderTop() {
      const semester = el('select', { 'aria-label': 'Семестр' }, model.sems.map((s) => el('option', { value: s.id }, s.name)));
      semester.value = String(model.semesterId);
      semester.onchange = () => openSemester(semester.value, accountId());

      let accountPicker = null;
      if (account && account.options.length > 1) {
        accountPicker = el('select', { 'aria-label': 'Учётная запись' }, [...account.options].map((o) => el('option', { value: o.value }, o.textContent.trim())));
        accountPicker.value = account.value;
        accountPicker.onchange = () => openSemester(model.semesterId, accountPicker.value);
      }
      const group = C.groupFromOption(account?.selectedOptions[0]?.textContent || '');
      const lessons = nextLessons();
      const myChanges = changes.filter((c) => ids.has(c.kmId));
      const days = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

      top.replaceChildren(...[
        el('h2', {}, 'Обучение'),
        model.week && el('span', { class: 'muted' }, `${model.week} неделя`),
        model.sems.length > 0 && account && semester,
        accountPicker,
        popButton('info', group ? `${group} · учебный план` : 'Учебный план'),
        model.excused.length > 0 && popButton('excused', `Справки · ${model.excused.length}`),
        lessons && popButton('pairs', `Пары: ${lessons.today ? 'сегодня' : days[lessons.date.getDay()]} ${lessons.list[0].from}`),
        myChanges.length > 0 && popButton('changes', `Новые баллы · ${myChanges.length}`),
      ].filter(Boolean));

      let body = null;
      if (state.pop === 'info') {
        const plan = [...original.querySelectorAll('a[href]')].find((a) => a.textContent.includes('Учебный план'));
        body = el('div', { class: 'pop' },
          model.direction && el('span', {}, el('b', {}, 'Направление: '), model.direction),
          model.profile && el('span', {}, el('b', {}, 'Профиль: '), model.profile),
          plan ? link(plan.href, plan.textContent.trim()) : el('span', { class: 'muted' }, 'Ссылка на учебный план есть только в оригинальном виде.'),
          account && el('span', {}, el('b', {}, 'Учётная запись: '), account.selectedOptions[0]?.textContent.trim()));
      } else if (state.pop === 'excused') {
        body = el('div', { class: 'pop' }, model.excused.map((t) => el('span', {}, t.to && t.to !== t.from ? `Справка с ${t.from} по ${t.to}` : `Справка ${t.from}`)));
      } else if (state.pop === 'pairs' && lessons) {
        body = el('div', { class: 'pop column' },
          el('b', {}, lessons.today ? 'Сегодня' : dateTitle(lessons.date)),
          lessons.list.map((l) => el('span', {}, `${l.from}–${l.to} · ${l.name}${l.type ? ` (${l.type})` : ''} · ауд. ${l.room}`,
            l.status === 'now' ? ` · идёт, ещё ${C.duration(l.left)}` : l.status === 'next' ? ` · через ${C.duration(l.left)}` : '')),
          state.schedule.stale && el('span', { class: 'muted' }, 'Нет связи с miet.ru, копия от ' + stampTitle(state.schedule.fetchedAt)),
          link('https://miet.ru/schedule/', 'Всё расписание'));
      } else if (state.pop === 'changes' && myChanges.length) {
        body = el('div', { class: 'pop column' },
          myChanges.map((c) => el('span', {}, el('b', {}, c.subject), ` · ${c.km}: ${S.ballText(c.from)} → ${S.ballText(c.to)} из ${c.max} (${stampTitle(c.at)})`)),
          el('div', {}, button('Прочитано', async () => {
            changes = changes.filter((c) => !ids.has(c.kmId));
            state.pop = null;
            await store.set('changes', changes);
            renderTop();
          }, { class: 'small-btn' })));
      }
      pop.replaceChildren(...[body].filter(Boolean));
    }

    function renderNotices() {
      const list = [
        model.hasDebts && 'Есть задолженности: даты пересдач и подтверждение явки есть только в оригинальном виде.',
        model.hasChoice && 'Нужно выбрать дисциплины: это делается только в оригинальном виде.',
        model.hasOffsets && 'Есть перезачтённые дисциплины: они показаны только в оригинальном виде.',
      ].filter(Boolean);
      // Вид переключается только в настройках расширения.
      notices.replaceChildren(...list.map((message) => el('div', { class: 'notice', role: 'status' }, el('span', {}, message),
        button('Настройки Orioks Plus', () => globalThis.OrioksPlusSettings?.open(), { class: 'small-btn' }))));
    }

    // ---------- Таблица ----------
    const allWeeks = model.subjects.flatMap((s) => s.kms.map((k) => k.week));
    const firstWeek = Math.min(1, ...allWeeks);
    const weeks = Array.from({ length: Math.max(18, ...allWeeks) - firstWeek + 1 }, (_, i) => firstWeek + i);
    const columns = `var(--name-width, minmax(170px, 262px)) 84px repeat(${weeks.length}, minmax(0, 1fr))`;

    const stateText = (k) => ({
      done: `${k.ball} из ${k.max}`, zero: `0 из ${k.max}`, miss: `не был (н), максимум ${k.max}`, late: `балл не проставлен, до ${k.max}`,
      open: `впереди, до ${k.max}` + (k.ball === null ? '' : ` (в ОРИОКС уже стоит ${k.ball < 0 ? '«н»' : k.ball})`),
    }[k.state]);

    const countText = (n) => {
      const a = n % 10, b = n % 100;
      return n === 0 ? 'мероприятий нет' : `${n} ${a === 1 && b !== 11 ? 'мероприятие' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'мероприятия' : 'мероприятий'}`;
    };

    const cellKm = (k) => {
      const graded = k.state === 'done' || k.state === 'zero' || k.state === 'miss';
      return el('span', {
        class: `km ${graded ? 'g' + S.kmTone(k) : k.state}`,
        title: `${k.type}${k.code === 'Итог' ? '' : ' ' + k.code}${k.name ? ': ' + k.name : ''} — ${stateText(k)}`,
      }, graded ? S.ballText(k.ball) : String(k.max));
    };

    function renderTable() {
      const scroll = table.scrollLeft;
      const head = el('div', { class: 'tr th' }, el('span', { 'aria-hidden': 'true' }, 'Дисциплина'), el('span', { 'aria-hidden': 'true' }, 'Балл'),
        weeks.map((w) => {
          const count = S.weekKms(model.subjects, w).length;
          return el('button', {
            type: 'button', class: w === model.week ? 'now' : '', 'data-week': String(w), 'aria-pressed': String(w === state.week),
            title: `Неделя ${w}: ${countText(count)}${w === model.week ? ' (сейчас)' : ''}. Показать всё за неделю`,
            'aria-label': `Неделя ${w}, ${countText(count)}${w === model.week ? ', сейчас' : ''}. Показать всё за неделю`,
            onclick: () => pickWeek(w),
          }, String(w));
        }));
      head.style.gridTemplateColumns = columns;
      const rows = model.subjects.map((s) => {
        const scored = s.nowMax > 0 || s.ahead;
        const word = S.gradeNow(s);
        const summary = scored ? `${s.points} из ${s.nowMax}${word ? `, ${model.isCurrent ? 'сейчас' : 'оценка'}: ${word}` : ''}` : 'оценок ещё нет';
        const row = el('button', {
          type: 'button', class: 'tr row', 'data-id': s.id, 'aria-pressed': String(s.id === state.subject && state.week === null),
          'aria-label': `${s.name}: ${summary}. Показать подробности`,
          onclick: () => pick(s.id),
        },
        el('span', { class: 'subject' }, el('i', { class: 'dot' + (s.nowKm ? ' on' : ''), title: s.nowKm ? 'Есть мероприятие на этой неделе' : '' }), el('span', {}, s.name)),
        el('span', { class: 'total', title: summary }, el('b', { class: 'g' + S.subjectTone(s) }, scored ? String(s.points) : '–'), el('small', {}, scored ? '/' + s.nowMax : '')),
        weeks.map((w) => {
          const here = s.kms.filter((k) => k.week === w);
          return el('span', { class: ['cell', w === model.week && 'now', w === state.week && 'sel', here.length === 2 && 'two', here.length > 2 && 'many'].filter(Boolean).join(' ') }, here.map(cellKm));
        }));
        row.style.gridTemplateColumns = columns;
        return row;
      });
      table.replaceChildren(el('div', {}, head, rows.length ? rows : el('p', { class: 'muted' }, 'В этом семестре дисциплин нет.')));
      table.scrollLeft = scroll;
    }

    function pickWeek(w) {
      // Повторный щелчок по той же неделе возвращает подробности предмета.
      state.week = state.week === w ? null : w;
      state.km = null;
      renderTable();
      renderPanel();
      panel.classList.remove('swap');
      void panel.offsetWidth;
      panel.classList.add('swap');
      shadow.querySelector(`.th button[data-week="${w}"]`)?.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest' });
    }

    function pick(id) {
      if (state.subject !== id || state.week !== null) { state.km = null; state.newsOpen = false; }
      state.week = null;
      state.subject = id;
      ui.subject = id;
      saveUi();
      renderTable();
      renderPanel();
      // Перезапуск анимации появления подробностей при смене предмета.
      panel.classList.remove('swap');
      void panel.offsetWidth;
      panel.classList.add('swap');
      shadow.querySelector(`.row[data-id="${id}"]`)?.focus({ preventScroll: true });
      load(picked());
    }

    // ---------- Новости и консультации ----------
    async function getList(path) {
      const response = await pageFetch(path, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
      if (!response.ok) throw new Error(String(response.status));
      let value = JSON.parse(await response.text());
      // ОРИОКС отдаёт список, дважды упакованный в строку.
      for (let i = 0; i < 2 && typeof value === 'string'; i++) value = JSON.parse(value);
      if (!Array.isArray(value)) throw new Error('неизвестный формат');
      return value;
    }

    function load(s) {
      if (!s || remote.has(s.id)) return;
      const entry = { news: undefined, cons: undefined };
      remote.set(s.id, entry);
      const query = 'discipline_id=' + encodeURIComponent(s.id);
      const done = () => { if (state.subject === s.id) renderInfo(); };
      getList('/student/news?' + query).then((v) => { entry.news = v; }, () => { entry.news = null; }).then(done);
      getList(`/student/consultation?${query}&preps=${encodeURIComponent(JSON.stringify(s.teachers.map((t) => t.login)))}`)
        .then((v) => { entry.cons = v; }, () => { entry.cons = null; }).then(done);
    }

    function reload(s) {
      remote.delete(s.id);
      load(s);
      renderInfo();
    }

    // Обычный щелчок открывает окно, щелчок с Ctrl или средней кнопкой — страницу в новой вкладке.
    function resourcesLink(s) {
      const url = `/student/ir/?id_dis=${encodeURIComponent(s.id)}&id_science=${encodeURIComponent(s.scienceId)}`;
      return link(url, 'Ресурсы', {
        class: 'small-btn', 'data-res': '1',
        onclick: (event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !globalThis.OrioksPlusResources) return;
          if (!globalThis.OrioksPlusTheme.settings().resources) return; // как на сайте: новая вкладка
          event.preventDefault();
          globalThis.OrioksPlusResources.open({ title: s.name, url, opener: event.currentTarget });
        },
      });
    }

    // ---------- Подробности ----------
    const info = el('div', { class: 'info' });
    const block = (label, ...content) => el('div', {}, el('div', { class: 'label' }, label), content);

    function renderInfo() {
      const s = picked();
      if (!s) return info.replaceChildren();
      const data = remote.get(s.id) || {};
      const focused = shadow.activeElement?.dataset?.news;

      const cons = data.cons === undefined ? el('p', { class: 'muted' }, 'Загружаю…')
        : data.cons === null ? el('p', {}, button('Не загрузились — повторить', () => reload(s), { class: 'small-btn' }))
          : data.cons.length ? data.cons.map((c) => el('p', {}, String(c.name || [c.time, c.room].filter(Boolean).join(', ')), ' ', S.safeUrl(c.url) && link(S.safeUrl(c.url), 'ссылка')))
            : el('p', {}, 'не назначены');

      const news = Array.isArray(data.news) ? data.news.filter((n) => n?.title) : null;
      const newsLabel = data.news === undefined ? 'Новости…' : news ? `Новости · ${news.length}` : 'Новости: повторить';
      const newsButton = button(newsLabel, () => {
        if (!news) return reload(s);
        state.newsOpen = !state.newsOpen;
        renderInfo();
      }, { class: 'small-btn', 'data-news': '1', 'aria-expanded': String(Boolean(state.newsOpen && news)), disabled: data.news === undefined || news?.length === 0 });

      const kaf = s.kaf;
      info.replaceChildren(...[
        s.teachers.length > 0 && block('Преподаватели', s.teachers.map((t) => el('p', { class: 'teacher' }, el('span', {}, t.name),
          t.email && el('br'), t.email && el('a', { href: 'mailto:' + t.email }, t.email)))),
        el('div', { class: 'facts' }, el('span', { class: 'label' }, /экзамен/i.test(s.control) ? 'Экзамен' : 'Зачёт'), el('span', {}, s.exam || 'дата не назначена')),
        block('Консультации', cons),
        el('div', { class: 'links' },
          s.moodle !== null && link('/mdl-gateway/course?science_id=' + encodeURIComponent(s.moodle), 'Курс Moodle', { class: 'small-btn main-link' }),
          s.scienceId !== null && resourcesLink(s),
          newsButton),
        state.newsOpen && news && el('ul', { class: 'news' }, news.map((n) => el('li', {},
          S.safeUrl(n.url) ? link(S.safeUrl(n.url), n.title) : n.title, n.show_bell && el('b', {}, ' · новое')))),
        kaf && el('div', { class: 'kaf' },
          el('div', {}, 'Кафедра: ', kaf.url ? link(kaf.url, kaf.name) : kaf.name),
          el('div', {}, [kaf.room && 'ауд. ' + kaf.room, kaf.phone].filter(Boolean).join(' · '),
            kaf.email && ' · ', kaf.email && el('a', { href: 'mailto:' + kaf.email }, kaf.email))),
      ].filter(Boolean));
      if (focused) info.querySelector('[data-news]')?.focus({ preventScroll: true });
    }

    /** Оценка мероприятия или, если её нет, до скольки баллов оно ещё может принести. Ввести свою нельзя. */
    function kmValue(k) {
      if (S.isGraded(k)) return el('span', { class: 'score g' + S.kmTone(k), title: stateText(k) }, `${S.ballText(k.ball)} из ${k.max}`);
      return el('span', { class: 'pend ' + k.state, title: stateText(k) }, `до ${k.max}`);
    }

    const kmTitle = (k) => (k.code === 'Итог' ? k.type : `${k.type} ${k.code}`);
    const kmNote = (k) => [k.name, k.state === 'open' && k.ball !== null ? `в ОРИОКС стоит ${k.ball < 0 ? '«н»' : k.ball}` : k.state === 'late' ? 'балл не проставлен' : ''].filter(Boolean).join(' · ');

    function kmActions(km) {
      return km ? el('span', { class: 'actions' }, el('b', {}, km.code + ':'),
        km.resources.map((r) => link(r.url, r.name, { title: r.type })),
        !km.resources.length && el('span', { class: 'muted' }, 'файлов нет'),
        link('/student/homework/create?km_id=' + encodeURIComponent(km.id), 'Домашнее задание'),
        link('/feedback/manage/create?id_km=' + encodeURIComponent(km.id), 'Обратная связь'))
        : el('span', { class: 'muted' }, 'Нажмите на мероприятие: файлы и задания');
    }

    const pickKm = (k) => {
      state.km = state.km === k.id ? null : k.id;
      renderPanel();
      shadow.querySelector(`.line > button[data-km="${k.id}"]`)?.focus({ preventScroll: true });
    };

    /** Вместо предмета: все мероприятия выбранной недели по всем предметам. */
    function renderWeekPanel() {
      const w = state.week;
      const items = S.weekKms(model.subjects, w);
      const sum = S.weekSummary(items);
      const km = items.find((i) => i.km.id === state.km)?.km;
      panel.hidden = false;
      const lines = items.map(({ subject: s, km: k }) => {
        const title = kmTitle(k);
        const sub = kmNote(k);
        return el('div', { class: 'line wk' + (k.id === state.km ? ' picked' : '') },
          el('button', { type: 'button', class: 'to-subject', title: `Открыть предмет: ${s.name}`, onclick: () => pick(s.id) }, el('span', {}, s.name)),
          el('button', { type: 'button', 'data-km': k.id, 'aria-pressed': String(k.id === state.km), title: sub ? `${title} — ${sub}` : title, onclick: () => pickKm(k) },
            el('span', {}, title), sub && el('span', {}, sub)),
          el('span', { class: 'value' }, kmValue(k)));
      });
      panel.replaceChildren(
        el('div', { class: 'panel-head' },
          el('h3', {}, `Неделя ${w}`),
          w === model.week && el('span', { class: 'muted' }, 'сейчас'),
          el('span', { class: 'pill' }, countText(sum.count)),
          sum.count > 0 && el('span', { class: 'pill', title: 'Мероприятия, за которые баллы уже проставлены' }, `оценено ${sum.graded} из ${sum.count}`),
          el('button', { type: 'button', class: 'small-btn', onclick: () => pickWeek(w) }, 'Закрыть')),
        el('div', { class: 'body' },
          el('div', { class: 'main' },
            sum.count ? el('div', { class: 'wkl' }, lines) : el('p', { class: 'muted' }, 'На этой неделе мероприятий нет.'),
            sum.count > 0 && el('div', { class: 'under' }, kmActions(km)))));
    }

    function renderPanel() {
      if (state.week !== null) return renderWeekPanel();
      const s = picked();
      panel.hidden = !s;
      if (!s) return;
      const km = s.kms.find((k) => k.id === state.km);

      const lines = s.kms.map((k) => {
        const title = kmTitle(k);
        const sub = kmNote(k);
        return el('div', { class: 'line' + (k.id === state.km ? ' picked' : '') },
          el('span', { class: 'week' + (k.week === model.week ? ' now' : '') }, `${k.week} нед.`),
          el('button', { type: 'button', 'data-km': k.id, 'aria-pressed': String(k.id === state.km), title: sub ? `${title} — ${sub}` : title, onclick: () => pickKm(k) },
            el('span', {}, title), sub && el('span', {}, sub)),
          el('span', { class: 'value' }, kmValue(k)));
      });

      const actions = kmActions(km);
      const kms = el('div', { class: 'kms' }, lines);
      kms.style.setProperty('--rows', String(Math.max(1, Math.ceil(s.kms.length / 2))));

      const word = S.gradeNow(s);
      panel.replaceChildren(
        el('div', { class: 'panel-head' },
          el('h3', {}, s.name), el('span', { class: 'muted' }, s.control),
          word && el('span', { class: 'pill grade g' + S.subjectTone(s), title: `${s.points} из ${s.nowMax}` }, el('b', {}, `${model.isCurrent ? 'Сейчас' : 'Оценка'}: ${word}`)),
          S.targets(s).map((t) => el('span', { class: 'pill', title: `Порог ${t.points} баллов` },
            t.status === 'done' ? `${t.label}: набрано` : `до ${t.until} ещё ${t.need}${t.status === 'retake' ? ' (с пересдачами)' : t.status === 'no' ? ' (уже не набрать)' : ''}`))),
        el('div', { class: 'body' },
          el('div', { class: 'main' },
            s.kms.length ? kms : el('p', { class: 'muted' }, 'График контрольных мероприятий не заполнен.'),
            s.kms.length > 0 && el('div', { class: 'under' }, actions)),
          info),
      );
      renderInfo();
    }

    function renderAll() {
      renderTop();
      renderNotices();
      renderTable();
      renderPanel();
      load(picked());
      // Оригинал скрывается, только когда новый вид уже нарисован.
      original.style.display = 'none';
      page.classList.add('op-study');
    }

    Theme.onChange((settings) => root.classList.toggle('anim', settings.anim));
    original.before(host);
    renderAll();
    Theme.ready();

    // Расписание подгружается после баллов и не задерживает их.
    if (model.isCurrent) {
      const group = (await store.get('manualGroup')) || (await findAutoGroup());
      const entry = group && (await getSchedule(group));
      state.schedule = entry ? { lessons: entry.schedule.lessons, fetchedAt: entry.fetchedAt, stale: entry.stale, anchor: await store.get('anchor') } : null;
      if (!shadow.activeElement) renderTop();
      setInterval(() => { if (!document.hidden && !shadow.activeElement) renderTop(); }, 60000);
    }
  } catch (error) {
    host?.remove();
    original.style.display = '';
    page.classList.remove('op-study');
    console.warn('[Orioks Plus] новый вид «Обучения» отключён:', error);
  } finally {
    Theme.ready();
  }
})();
