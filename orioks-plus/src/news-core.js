// Архив новостей: разбор строк главной страницы, поиск по заголовку, группы по месяцам и по курсам. Без DOM.
(() => {
  const F = typeof module !== 'undefined' ? require('./files-core.js') : globalThis.OrioksPlusFiles;
  const DAY = 864e5;

  /** «2026-11-19 14:38:20» или «19.11.2026 14:38» -> Date; иначе null. */
  function parseDate(text) {
    const t = String(text || '').trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
    let y, mo, d, rest;
    if (m) {
      [y, mo, d, rest] = [Number(m[1]), Number(m[2]) - 1, Number(m[3]), m.slice(4)];
    } else {
      m = /^(\d{1,2})\.(\d{2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
      if (!m) return null;
      [y, mo, d, rest] = [Number(m[3]), Number(m[2]) - 1, Number(m[1]), m.slice(4)];
    }
    const date = new Date(y, mo, d, Number(rest[0] || 0), Number(rest[1] || 0), Number(rest[2] || 0));
    return date.getMonth() === mo && date.getDate() === d ? date : null;
  }

  /** Номер новости из адреса: «main/view-news?id=837» или «/main/view-news/837». */
  function newsId(href) {
    const m = /view-news(?:\?(?:[^#]*&)?id=|\/)(\d+)/.exec(String(href || ''));
    return m ? m[1] : '';
  }

  /** Новости из списка пар «дата, заголовок, адрес»; строки, которые не разобрались, пропускаются. */
  function parseItems(rows) {
    const items = [];
    for (const row of rows) {
      const title = String(row?.title || '').replace(/\s+/g, ' ').trim();
      const date = parseDate(row?.dateText);
      const url = F.safeLink(row?.href, row?.base || 'https://orioks.miet.ru/');
      if (!title || !date || !url) continue;
      items.push({ id: newsId(row.href) || url, dateText: String(row.dateText).trim(), date, title, url });
    }
    return items.sort((a, b) => b.date - a.date);
  }

  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const countTitle = (n) => `${n} ${plural(n, 'запись', 'записи', 'записей')}`;

  // ---------- Поиск ----------
  const fold = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const WORD = /[\p{L}\p{N}]+/gu;
  const words = (s) => fold(s).match(WORD) || [];

  /** Все слова запроса должны быть началом какого-нибудь слова заголовка; ё и е не различаются. */
  function matches(title, query) {
    const q = words(query);
    if (!q.length) return true;
    const t = words(title);
    return q.every((w) => t.some((x) => x.startsWith(w)));
  }

  /** Заголовок отрезками; hit: true у совпавшей части слова. Строка склеивается обратно без потерь. */
  function highlight(title, query) {
    const text = String(title);
    const q = words(query);
    if (!q.length) return [{ text, hit: false }];
    const parts = [];
    let last = 0;
    for (const m of text.matchAll(WORD)) {
      const w = fold(m[0]);
      const hit = q.filter((x) => w.startsWith(x)).sort((a, b) => b.length - a.length)[0];
      if (!hit) continue;
      if (m.index > last) parts.push({ text: text.slice(last, m.index), hit: false });
      parts.push({ text: m[0].slice(0, hit.length), hit: true });
      last = m.index + hit.length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), hit: false });
    return parts.length ? parts : [{ text, hit: false }];
  }

  // ---------- Отбор ----------
  /** Начало текущего семестра: последний из известных, который уже наступил. */
  function currentSemesterStart(starts, now) {
    const past = starts.filter((s) => s <= now);
    return past.length ? past[past.length - 1] : null;
  }

  /**
   * filter: all | unread | month | semester. unread — множество номеров новостей.
   * Возвращает только подходящие новости в прежнем порядке.
   */
  function select(items, { query = '', filter = 'all', unread = new Set(), starts = [], now = new Date() } = {}) {
    const since = filter === 'month' ? new Date(now.getTime() - 30 * DAY) : filter === 'semester' ? currentSemesterStart(starts, now) : null;
    return items.filter((it) => {
      if (filter === 'unread' && !unread.has(it.id)) return false;
      if (since && it.date < since) return false;
      return matches(it.title, query);
    });
  }

  // ---------- Группы ----------
  const monthKey = (d) => `m${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

  function collect(items, keyOf) {
    const groups = new Map();
    for (const it of items) {
      const { key, ...info } = keyOf(it);
      if (!groups.has(key)) groups.set(key, { key, ...info, items: [] });
      groups.get(key).items.push(it);
    }
    return [...groups.values()];
  }
  const sized = (nodes) => nodes.map((n) => {
    const children = n.children ? sized(n.children) : null;
    return { ...n, ...(children && { children }), count: children ? children.reduce((s, c) => s + c.count, 0) : n.items.length };
  });

  /** Месяцы, новые сверху. */
  function byMonths(items) {
    return sized(collect(items, (it) => ({ key: monthKey(it.date), title: `${F.MONTH_NAMES[it.date.getMonth()]} ${it.date.getFullYear()}`, year: it.date.getFullYear() })));
  }

  /** Курс > семестр > неделя. Без дат семестров возвращает null: вызывающий показывает месяцы. */
  function byCourses(items, starts) {
    if (!starts.length) return null;
    const place = (it) => F.studyPosition(it.date, starts);
    const courses = collect(items, (it) => {
      const p = place(it);
      if (p.course === null) return { key: 'before', title: 'До начала учёбы', flat: true };
      const year = F.academicYear(p.start);
      return { key: `c${p.course}`, title: `${p.course} курс`, note: `${year}/${String(year + 1).slice(2)}`, course: p.course };
    });
    return sized(courses.map((course) => {
      if (course.flat) return course;
      const semesters = collect(course.items, (it) => {
        const p = place(it);
        return { key: `${course.key}s${p.half}`, title: `${p.half} семестр` };
      });
      return {
        key: course.key, title: course.title, note: course.note, course: course.course,
        children: semesters.map((sem) => ({
          key: sem.key, title: sem.title,
          children: collect(sem.items, (it) => {
            const p = place(it);
            if (p.week === null) return { key: `${sem.key}after`, title: 'После учебных недель' };
            return { key: `${sem.key}w${p.week}`, title: `Неделя ${p.week}`, range: F.weekRange(it.date) };
          }),
        })),
      };
    }));
  }

  /** Какие группы раскрыты, пока нет поиска и отбора: две последние группы месяцев или последняя неделя-пара. */
  function defaultOpen(groups, mode) {
    const open = new Set();
    if (mode === 'months') {
      groups.slice(0, 2).forEach((g) => open.add(g.key));
      return open;
    }
    const course = groups.find((g) => g.children);
    if (!course) return open;
    open.add(course.key);
    const sem = course.children[0];
    open.add(sem.key);
    sem.children.slice(0, 2).forEach((w) => open.add(w.key));
    return open;
  }

  /** Ключ группы, к которой ведёт чип «Перейти»: год в режиме месяцев, курс в режиме курсов. */
  function jumpTargets(groups, mode) {
    if (mode === 'months') {
      const seen = new Map();
      for (const g of groups) if (!seen.has(g.year)) seen.set(g.year, g.key);
      return [...seen].map(([year, key]) => ({ key, title: String(year) }));
    }
    return groups.map((g) => ({ key: g.key, title: g.course ? `${g.course} курс` : 'До учёбы' }));
  }

  const api = { parseDate, newsId, parseItems, countTitle, matches, highlight, select, currentSemesterStart, byMonths, byCourses, defaultOpen, jumpTargets };
  globalThis.OrioksPlusNews = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
