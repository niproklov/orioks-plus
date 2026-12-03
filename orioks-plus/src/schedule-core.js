// Чистая логика расписания: без DOM и сети.
(() => {
  const CYCLE_NAMES = ['1-й числитель', '1-й знаменатель', '2-й числитель', '2-й знаменатель'];
  const DAY_NAMES = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

  const mod = (n, m) => ((n % m) + m) % m;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mondayOf = (d) => addDays(d, -mod(d.getDay() - 1, 7));
  const iso = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  /** «13 неделя 1 числитель» -> { week: 13, cycle: 0 } */
  function parseWeekText(text) {
    const m = /(\d+)\s*неделя\s*([12])\s*(числитель|знаменатель)/i.exec(text || '');
    if (!m) return null;
    return { week: Number(m[1]), cycle: (Number(m[2]) - 1) * 2 + (m[3].toLowerCase() === 'знаменатель' ? 1 : 0) };
  }

  /** «1-й числитель» без номера недели (так пишет miet.ru) -> { week: null, cycle: 0 } */
  function parseCycleText(text) {
    const m = /([12])\s*-?\s*(?:й)?\s*(числитель|знаменатель)/i.exec(text || '');
    if (!m) return null;
    return { week: null, cycle: (Number(m[1]) - 1) * 2 + (m[2].toLowerCase() === 'знаменатель' ? 1 : 0) };
  }

  const makeAnchor = (parsed, today) => ({ monday: iso(mondayOf(today)), week: parsed.week, cycle: parsed.cycle });

  /** Тип и номер недели для любой даты относительно известной недели. */
  function weekInfo(date, anchor) {
    if (!anchor) return null;
    const shift = Math.round((mondayOf(date) - fromIso(anchor.monday)) / (7 * 864e5));
    return { week: anchor.week == null ? null : anchor.week + shift, cycle: mod(anchor.cycle + shift, 4) };
  }

  /** «ПМ-31 (2024 г., бакалавры)» -> «ПМ-31» */
  function groupFromOption(text) {
    const name = String(text || '').split('(')[0].trim();
    return /^[A-Za-zА-ЯЁа-яё]{1,8}-?\d[\wА-ЯЁа-яё.\-]*$/.test(name) ? name : null;
  }

  const hhmm = (s) => (/T(\d\d:\d\d)/.exec(s || '') || [])[1] || null;

  /** Ответ miet.ru -> плоский список пар. Непонятные записи пропускаются. */
  function parseData(json) {
    if (!json || !Array.isArray(json.Data)) return null;
    const seen = new Set();
    const lessons = [];
    for (const x of json.Data) {
      const day = x?.Day % 7, cycle = x?.DayNumber, pair = x?.Time?.Code;
      const from = hhmm(x?.Time?.TimeFrom), to = hhmm(x?.Time?.TimeTo);
      const raw = x?.Class?.Name;
      if (!Number.isInteger(day) || !Number.isInteger(cycle) || !from || !to || !raw) continue;
      const type = /\[([^\]]+)\]\s*$/.exec(raw);
      const lesson = {
        day, cycle, pair, from, to,
        name: raw.replace(/\s*\[[^\]]+\]\s*$/, '').trim(),
        type: type ? type[1] : '',
        room: x.Room?.Name || '',
        teacher: x.Class.Teacher || '',
        teacherFull: x.Class.TeacherFull || x.Class.Teacher || '',
      };
      const key = JSON.stringify(lesson);
      if (!seen.has(key)) { seen.add(key); lessons.push(lesson); }
    }
    if (json.Data.length && !lessons.length) return null; // формат изменился
    return { semester: json.Semestr || '', lessons };
  }

  /** Пары дня. Три и больше одинаковых подряд склеиваются в один блок. */
  function dayLessons(lessons, day, cycle) {
    const list = lessons
      .filter((l) => l.day === day && l.cycle === cycle)
      .sort((a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name));
    const same = (a, b) => a.name === b.name && a.type === b.type && a.room === b.room && a.teacher === b.teacher && a.groups === b.groups;
    const out = [];
    for (let i = 0; i < list.length;) {
      let j = i + 1;
      while (j < list.length && same(list[i], list[j]) && list[j].pair === list[j - 1].pair + 1) j++;
      if (j - i >= 3) out.push({ ...list[i], to: list[j - 1].to, count: j - i });
      else for (let k = i; k < j; k++) out.push({ ...list[k], count: 1 });
      i = j;
    }
    return out;
  }

  /** Номер пары для карточки: «2» или «5–6» для склеенного блока. Пустая строка, если номера нет. */
  function pairLabel(lesson) {
    if (!Number.isInteger(lesson?.pair)) return '';
    return lesson.count > 1 ? `${lesson.pair}–${lesson.pair + lesson.count - 1}` : String(lesson.pair);
  }

  // ---------- Расписание преподавателей ----------
  /** Для поиска: строчные буквы, «ё» = «е», без знаков препинания. */
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  const byRu = (a, b) => a.localeCompare(b, 'ru');

  /**
   * Расписания всех групп -> компактный индекс по преподавателям.
   * entries: [{ group, lessons }]. Одна пара у нескольких групп склеивается в одну запись со списком групп.
   * Пара хранится массивом [день, цикл, номер пары, начало, конец, предмет, тип, аудитория, группы].
   */
  function buildIndex(entries, builtAt = Date.now()) {
    const teachers = new Map();
    for (const { group, lessons } of entries) {
      for (const l of lessons) {
        const full = String(l.teacherFull || l.teacher || '').trim();
        if (!full) continue;
        const key = norm(full);
        let t = teachers.get(key);
        if (!t) teachers.set(key, t = { n: full, s: l.teacher || full, l: new Map() });
        const id = [l.day, l.cycle, l.pair, l.from, l.name, l.type, l.room].join('|');
        let rec = t.l.get(id);
        if (!rec) t.l.set(id, rec = [l.day, l.cycle, Number.isInteger(l.pair) ? l.pair : null, l.from, l.to, l.name, l.type, l.room, []]);
        if (!rec[8].includes(group)) rec[8].push(group);
      }
    }
    const list = [...teachers.values()].map((t) => ({ n: t.n, s: t.s, l: [...t.l.values()].map((r) => { r[8].sort(byRu); return r; }) }));
    list.sort((a, b) => byRu(a.n, b.n));
    return { v: 1, builtAt, groups: entries.length, teachers: list };
  }

  /** Сохранённый индекс -> готовый к поиску. Чужой или повреждённый формат даёт null. */
  function prepareIndex(raw) {
    if (!raw || raw.v !== 1 || !Array.isArray(raw.teachers)) return null;
    return {
      builtAt: Number(raw.builtAt) || 0, groups: raw.groups || 0, total: raw.total || raw.groups || 0, failed: raw.failed || 0,
      teachers: raw.teachers.filter((t) => t && t.n && Array.isArray(t.l)).map((t) => ({ ...t, tokens: norm(t.n).split(' ') })),
    };
  }

  /** Поиск по началу фамилии; дальше можно дописать имя или инициалы: «иванов и», «иванова анна». */
  function searchTeachers(index, query, limit = 30) {
    const words = norm(query).split(' ').filter(Boolean);
    if (!index || !words.length) return { items: [], more: false };
    const found = index.teachers.filter((t) => words.every((w, i) => t.tokens[i]?.startsWith(w)));
    return { items: found.slice(0, limit), more: found.length > limit };
  }

  /** Запись индекса -> список пар в том же виде, что и у группы (поле groups вместо преподавателя). */
  function teacherLessons(t) {
    return t.l.map(([day, cycle, pair, from, to, name, type, room, groups]) => (
      { day, cycle, pair: pair ?? undefined, from, to, name, type, room, teacher: '', teacherFull: '', groups: groups.join(', ') }));
  }

  const minutes = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

  /** Отмечает прошедшие, идущие и ближайшие пары сегодняшнего дня. */
  function withStatus(list, now) {
    const t = now.getHours() * 60 + now.getMinutes();
    const nextStart = list.map((l) => minutes(l.from)).filter((m) => m > t).sort((a, b) => a - b)[0];
    const anyNow = list.some((l) => minutes(l.from) <= t && t < minutes(l.to));
    return list.map((l) => {
      const a = minutes(l.from), b = minutes(l.to);
      if (t >= b) return { ...l, status: 'past' };
      if (t >= a) return { ...l, status: 'now', left: b - t };
      if (!anyNow && a === nextStart) return { ...l, status: 'next', left: a - t };
      return { ...l, status: 'later' };
    });
  }

  /** Первый учебный день после date (в пределах четырёхнедельного цикла). */
  function nextStudyDay(lessons, date, anchor) {
    for (let i = 1; i <= 28; i++) {
      const d = addDays(startOfDay(date), i);
      const info = weekInfo(d, anchor);
      if (!info) return null;
      const list = dayLessons(lessons, d.getDay(), info.cycle);
      if (list.length) return { date: d, list };
    }
    return null;
  }

  const duration = (min) => (min >= 60 ? `${Math.floor(min / 60)} ч ${min % 60} мин` : `${min} мин`);

  /** Пары на ближайшие days дней в формате iCalendar. Время МИЭТ — московское (UTC+3). */
  function toIcs(lessons, group, anchor, from, days = 28) {
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const utc = (d, t) => { const [h, m] = t.split(':').map(Number); return stamp(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), h - 3, m))); };
    // Строки длиннее 75 байт переносятся (требование формата).
    const fold = (line) => {
      let out = '', size = 0;
      for (const ch of line) {
        const n = new TextEncoder().encode(ch).length;
        if (size + n > 73) { out += '\r\n '; size = 1; }
        out += ch; size += n;
      }
      return out;
    };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orioks Plus//RU', 'CALSCALE:GREGORIAN'];
    for (let i = 0; i < days; i++) {
      const date = addDays(startOfDay(from), i);
      const info = weekInfo(date, anchor);
      if (!info) break;
      dayLessons(lessons, date.getDay(), info.cycle).forEach((l, n) => {
        lines.push('BEGIN:VEVENT', `UID:${iso(date)}-${l.from.replace(':', '')}-${n}-${encodeURIComponent(group)}@orioks-plus`,
          `DTSTAMP:${stamp(from)}`, `DTSTART:${utc(date, l.from)}`, `DTEND:${utc(date, l.to)}`,
          `SUMMARY:${esc(l.name + (l.type ? ` (${l.type})` : ''))}`, `LOCATION:${esc(l.room)}`,
          `DESCRIPTION:${esc(l.teacherFull)}`, 'END:VEVENT');
      });
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  const api = {
    CYCLE_NAMES, DAY_NAMES, addDays, mondayOf, iso, parseWeekText, makeAnchor, weekInfo,
    groupFromOption, parseCycleText, toIcs, parseData, dayLessons, withStatus, nextStudyDay, duration,
    pairLabel, buildIndex, prepareIndex, searchTeachers, teacherLessons,
  };
  globalThis.OrioksPlusCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
