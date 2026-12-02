// Разбор данных «Обучения» из #forang и расчёты по баллам. Без DOM: тестируется в Node.
(() => {
  const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const sum = (list, f) => Math.round(list.reduce((a, x) => a + f(x), 0) * 100) / 100;
  const text = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
  const list = (v) => (Array.isArray(v) ? v : []);

  /** Только обычные веб-адреса: из данных сайта не должна пройти ссылка вида javascript:. */
  const safeUrl = (u) => (/^(https?:\/\/|\/(?!\/))/i.test(text(u)) ? text(u) : '');

  /** Текущий семестр — последний из уже начавшихся. У будущих семестров date_start пуст. */
  function currentSemester(sems, today) {
    let best = null;
    for (const s of list(sems)) {
      const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s?.date_start || '');
      if (!m) continue;
      const start = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
      if (start <= today && (!best || start > best.start)) best = { id: s.id, start };
    }
    return best ? best.id : null;
  }

  function kmState(ball, week, currentWeek) {
    // Срок ещё впереди: заранее стоящие 0 и «н» не означают, что баллы уже потеряны.
    if (currentWeek && week > currentWeek && (ball === null || ball <= 0)) return 'open';
    if (ball === null) return currentWeek && week < currentWeek ? 'late' : 'open';
    if (ball < 0) return 'miss';
    return ball === 0 ? 'zero' : 'done';
  }

  function parseKm(k, control, currentWeek) {
    const max = num(k?.max_ball), week = num(k?.week);
    // Отметки за 0 баллов (например, посещение лекций) на оценку не влияют и не показываются.
    if (max === null || max <= 0 || week === null) return null;
    const ball = num(k.balls?.[0]?.ball);
    return {
      id: k.id, week, max, ball, bonus: Boolean(k.bonus),
      code: k.type ? text(k.sh || k.type.sh) : 'Итог',
      type: text(k.type?.name) || control,
      name: text(k.name),
      state: kmState(ball, week, currentWeek),
      resources: list(k.irs).map((r) => ({ name: text(r?.name) || 'Файл', type: text(r?.type), url: safeUrl(r?.link) })).filter((r) => r.url),
    };
  }

  const when = (date, time, room) => [text(date), text(time), text(room) && 'ауд. ' + text(room)].filter(Boolean).join(', ');

  /** JSON из #forang -> модель семестра. null, если формат незнаком. */
  function parseStudy(json, navWeek, today = new Date()) {
    if (!json || !Array.isArray(json.dises)) return null;
    const current = currentSemester(json.sems, today);
    const isCurrent = current === null ? json.is_last_semester !== false : json.id_semester === current;
    // Номер недели из шапки относится только к текущему семестру.
    const week = isCurrent ? navWeek || null : null;
    const subjects = [];
    for (const d of json.dises) {
      if (!d?.name || !Array.isArray(d.segments)) continue;
      const control = d.formControl?.name || 'Аттестация';
      const kms = d.segments.flatMap((s) => list(s?.allKms))
        .map((k) => parseKm(k, control, week)).filter(Boolean)
        .sort((a, b) => a.week - b.week || (a.code === 'Итог') - (b.code === 'Итог'));
      const earned = (items) => sum(items, (k) => Math.max(0, k.ball ?? 0));
      // Как в ОРИОКС: прошедшие недели и уже оценённое на текущей.
      const due = kms.filter((k) => (week ? k.week < week || (k.week === week && k.ball !== null) : k.ball !== null));
      const kaf = d.science?.kaf;
      const moodle = json.dises_moodle?.[d.id];
      const total = num(d.grade_full?.b) ?? earned(kms);
      const nowPoints = num(d.grade?.b) ?? earned(due);
      const nowMax = num(d.mvb) ?? sum(due, (k) => k.max);
      // ОРИОКС не учитывает в текущем балле выставленное досрочно (за будущие недели),
      // поэтому показывается всё набранное. «Досрочный» излишек возможен только в идущем семестре.
      const points = Math.max(total, nowPoints);
      subjects.push({
        id: d.id, name: d.name, control, kms,
        total, nowPoints, nowMax, points,
        ahead: isCurrent && points > 0 && points > nowMax,
        gradeWord: text(d.grade?.w),
        nowKm: Boolean(d.now_km),
        debt: Boolean(d.debt),
        scienceId: d.id_science ?? null,
        moodle: moodle ?? null,
        exam: when(d.date_exam, d.time_exam, d.room_exam),
        teachers: list(d.preps).filter((p) => p?.name).map((p) => ({ name: text(p.name), email: text(p.email), login: text(p.login) })),
        kaf: kaf?.name ? { name: text(kaf.name), room: text(kaf.aud), phone: text(kaf.phone), email: text(kaf.email), url: safeUrl(kaf.link) } : null,
      });
    }
    // Предметы есть, но ни в одном нет мероприятий в привычном виде — формат, видимо, изменился.
    if (json.dises.length && !subjects.some((s) => s.kms.length)) return null;
    const sems = list(json.sems).filter((s) => s?.name).map((s) => ({ id: s.id, name: s.name, start: text(s.date_start) }));
    return {
      semesterId: json.id_semester, semester: sems.find((s) => s.id === json.id_semester)?.name || '', sems,
      isCurrent, week, subjects,
      direction: text(json.np?.name), profile: text(json.op?.name),
      excused: list(json.student?.timeUnvisits).filter((t) => t?.date_start).map((t) => ({ from: text(t.date_start), to: text(t.date_end) })),
      hasDebts: list(json.dolg_dises).length > 0 || subjects.some((s) => s.debt),
      hasChoice: list(json.choosable_dises).length > 0,
      hasOffsets: list(json.offset_dises).length > 0,
    };
  }

  const isPass = (control) => /^\s*зач[её]т/i.test(control);

  /** Пороги: 50 — удовлетворительно (зачтено), 70 — хорошо, 86 — отлично. */
  function targetsFor(control) {
    return isPass(control) ? [{ points: 50, label: 'зачёт', until: 'зачёта' }]
      : [{ points: 50, label: '«3»', until: '«3»' }, { points: 70, label: '«4»', until: '«4»' }, { points: 86, label: '«5»', until: '«5»' }];
  }

  function gradeFor(points, control) {
    const hit = targetsFor(control).filter((t) => points >= t.points).pop();
    return hit ? hit.label : isPass(control) ? 'без зачёта' : '«2»';
  }

  /** Сколько ещё нужно до каждой оценки и хватит ли непроверенных мероприятий. */
  function targets(subject) {
    const left = sum(subject.kms.filter((k) => !k.bonus && (k.state === 'open' || k.state === 'late')), (k) => k.max);
    const lost = sum(subject.kms.filter((k) => !k.bonus && (k.state === 'miss' || k.state === 'zero')), (k) => k.max);
    return targetsFor(subject.control).map((t) => {
      const need = Math.max(0, Math.round((t.points - subject.total) * 100) / 100);
      const status = need === 0 ? 'done' : need <= left ? 'possible' : need <= left + lost ? 'retake' : 'no';
      return { ...t, need, left, lost, status };
    });
  }

  /** Все мероприятия недели по всем предметам: в порядке предметов, внутри предмета как в графике. */
  function weekKms(subjects, week) {
    const items = [];
    for (const subject of subjects || []) for (const km of subject.kms || []) if (km.week === week) items.push({ subject, km });
    return items;
  }

  const isGraded = (k) => k.state === 'done' || k.state === 'zero' || k.state === 'miss';

  /** Сколько мероприятий на неделе и сколько из них уже оценено. */
  function weekSummary(items) {
    return { count: items.length, graded: items.filter((i) => isGraded(i.km)).length, subjects: new Set(items.map((i) => i.subject.id)).size };
  }

  const percent = (s) => (s.nowMax > 0 ? Math.floor((s.points / s.nowMax) * 100 + 1e-9) : null);
  /** Цвет балла по предмету: 6 — набрано больше, чем требуется к этой неделе. */
  const subjectTone = (s) => (s.ahead ? 6 : scoreTone(percent(s)));

  /** Словесная оценка. Слово ОРИОКС годится, только если он считал по тому же баллу. */
  function gradeNow(s) {
    if (s.ahead) return 'Супер';
    if (s.points === s.nowPoints) return s.gradeWord;
    const p = percent(s);
    if (p === null) return s.gradeWord;
    if (isPass(s.control)) return p >= 50 ? 'Зачтено' : 'Не зачтено';
    return p >= 86 ? 'Отлично' : p >= 70 ? 'Хорошо' : p >= 50 ? 'Удовл' : 'Неудовл';
  }

  /** Цвет итогового балла: 1 (плохо) … 5 (отлично), 0 — оценивать ещё нечего. */
  const scoreTone = (p) => (p === null ? 0 : p >= 86 ? 5 : p >= 70 ? 4 : p >= 50 ? 3 : p >= 20 ? 2 : 1);
  /** Цвет одной клетки: любой ненулевой балл не считается провалом. */
  const kmTone = (k) => {
    const share = Math.max(0, k.ball ?? 0) / k.max;
    return share >= 0.86 ? 5 : share >= 0.7 ? 4 : share >= 0.5 ? 3 : share > 0 ? 2 : 1;
  };

  const snapshot = (model) => Object.fromEntries(model.subjects.flatMap((s) => s.kms.map((k) => [k.id, k.ball])));

  /** Что изменилось в баллах по сравнению с прошлым снимком. Без снимка изменений нет. */
  function diff(previous, model, now) {
    if (!previous) return [];
    return model.subjects.flatMap((s) => s.kms
      .filter((k) => Object.hasOwn(previous, k.id) ? previous[k.id] !== k.ball : k.ball !== null)
      .map((k) => ({ at: now, kmId: k.id, subject: s.name, km: k.code, from: previous[k.id] ?? null, to: k.ball, max: k.max })));
  }

  const ballText = (b) => (b === null ? '—' : b < 0 ? 'н' : String(b));

  const api = { currentSemester, safeUrl, parseStudy, gradeFor, targets, weekKms, weekSummary, isGraded, percent, scoreTone, subjectTone, gradeNow, kmTone, snapshot, diff, ballText };
  globalThis.OrioksPlusStudy = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
