// Сообщения преподавателей: разбор страниц «Новости дисциплины», поиск, отбор, учёт новых. Без DOM.
(() => {
  const N = typeof module !== 'undefined' ? require('./news-core.js') : globalThis.OrioksPlusNews;
  const F = typeof module !== 'undefined' ? require('./files-core.js') : globalThis.OrioksPlusFiles;

  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const countTitle = (n) => `${n} ${plural(n, 'сообщение', 'сообщения', 'сообщений')}`;
  const subjectsTitle = (n) => `${n} ${plural(n, 'предмет', 'предмета', 'предметов')}`;

  /** «Дата публикации: 26.11.2026 11:46 , Дата изменения: 27.11.2026 18:06» */
  function parseDates(text) {
    const t = clean(text);
    const find = (label) => {
      const m = new RegExp(`${label}:\\s*(\\d{1,2}\\.\\d{2}\\.\\d{4}(?:\\s+\\d{1,2}:\\d{2})?)`, 'i').exec(t);
      return m ? { text: m[1], date: N.parseDate(m[1]) } : { text: '', date: null };
    };
    const published = find('публикации');
    const edited = find('изменения');
    return { published: published.date, publishedText: published.text, edited: edited.date, editedText: edited.text };
  }

  /** «Автор: Киселев Д.В. Комментариев: 0» */
  function parseFooter(text) {
    const t = clean(text);
    const author = /Автор:\s*(.*?)\s*(?:Комментариев:|$)/i.exec(t)?.[1] || '';
    const comments = Number(/Комментариев:\s*(\d+)/i.exec(t)?.[1] || 0);
    return { author, comments };
  }

  /** Номер сообщения из адреса «/student/news/view?id=47020». */
  function messageId(href) {
    const m = /\/news\/view(?:\?(?:[^#]*&)?id=|\/)(\d+)/.exec(String(href || ''));
    return m ? m[1] : '';
  }

  /**
   * Тело сообщения: абзацы из частей {text, href?}. Пустое отбрасывается, пробелы сжимаются,
   * ссылки остаются только веб-адресами.
   */
  function cleanBody(blocks, base) {
    const paragraphs = [];
    for (const block of blocks || []) {
      const parts = [];
      for (const part of block || []) {
        const text = String(part?.text || '').replace(/\s+/g, ' ');
        if (!text) continue;
        const href = part.href ? F.safeLink(part.href, base || 'https://orioks.miet.ru/') : '';
        const last = parts[parts.length - 1];
        if (last && !last.href && !href) last.text += text;
        else parts.push(href ? { text, href } : { text });
      }
      if (parts.length) {
        parts[0].text = parts[0].text.replace(/^\s+/, '');
        parts[parts.length - 1].text = parts[parts.length - 1].text.replace(/\s+$/, '');
        const kept = parts.filter((p) => p.text);
        if (kept.length) paragraphs.push(kept);
      }
    }
    return paragraphs;
  }

  /** Сообщения одного предмета из строк «заголовок, адрес, даты, подпись, тело». */
  function parseMessages(rows, subject) {
    const items = [];
    for (const row of rows || []) {
      const title = clean(row?.title);
      const dates = parseDates(row?.datesText);
      const url = F.safeLink(row?.href, row?.base || 'https://orioks.miet.ru/');
      if (!title || !dates.published || !url) continue;
      const foot = parseFooter(row.footerText);
      items.push({
        id: messageId(row.href) || url, title, date: dates.published, dateText: dates.publishedText,
        edited: dates.edited, editedText: dates.editedText, author: foot.author, comments: foot.comments, url,
        subjectId: String(subject?.id ?? ''), subject: clean(subject?.name), body: cleanBody(row.blocks, row.base),
      });
    }
    return items;
  }

  /** Сообщения всех предметов: без повторов, новые сверху. */
  function combine(lists) {
    const seen = new Map();
    for (const list of lists) for (const it of list) if (!seen.has(it.id)) seen.set(it.id, it);
    return [...seen.values()].sort((a, b) => b.date - a.date || String(b.id).localeCompare(String(a.id)));
  }

  const bodyText = (it) => (it.body || []).map((p) => p.map((x) => x.text).join('')).join(' ');
  /** Что ищется: заголовок, текст, предмет и автор. */
  const haystack = (it) => `${it.title} ${bodyText(it)} ${it.subject} ${it.author}`;

  /** filter: all | new. subjectId: '' — все предметы. */
  function select(items, { query = '', filter = 'all', subjectId = '', seen = new Set() } = {}) {
    return items.filter((it) => {
      if (filter === 'new' && seen.has(it.id)) return false;
      if (subjectId && it.subjectId !== subjectId) return false;
      return N.matches(haystack(it), query);
    });
  }

  /** Предметы, в которых есть сообщения (по алфавиту), и число остальных. */
  function subjects(items, disciplines) {
    const byId = new Map();
    for (const it of items) {
      if (!byId.has(it.subjectId)) byId.set(it.subjectId, { id: it.subjectId, name: it.subject, count: 0 });
      byId.get(it.subjectId).count++;
    }
    const withMessages = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const empty = (disciplines || []).filter((d) => !byId.has(String(d.id))).length;
    return { withMessages, empty };
  }

  const newOnes = (items, seen) => items.filter((it) => !seen.has(it.id));

  /** Первый запуск: всё имеющееся считается просмотренным; новыми станут только появившиеся позже. */
  function nextSeen(stored, items) {
    if (!Array.isArray(stored)) return { seen: new Set(items.map((it) => it.id)), baseline: true };
    return { seen: new Set(stored.map(String)), baseline: false };
  }

  /** Список просмотренных для хранения: не больше limit последних. */
  function packSeen(seen, items, limit = 500) {
    const order = new Map(items.map((it, i) => [it.id, i]));
    return [...seen].sort((a, b) => (order.has(a) ? order.get(a) : 1e9) - (order.has(b) ? order.get(b) : 1e9)).slice(0, limit);
  }

  const pack = (items, disciplines) => ({
    at: Date.now(),
    disciplines: (disciplines || []).map((d) => ({ id: String(d.id), name: clean(d.name) })),
    items: items.map((it) => ({ ...it, date: it.date.toISOString(), edited: it.edited ? it.edited.toISOString() : null })),
  });

  /** Сохранённое обратно в рабочий вид; повреждённое — null. */
  function unpack(raw) {
    try {
      if (!raw || !Array.isArray(raw.items) || !Array.isArray(raw.disciplines)) return null;
      const items = raw.items.map((it) => {
        const date = new Date(it.date);
        if (!it.title || Number.isNaN(date.getTime()) || !F.safeLink(it.url)) throw new Error('bad item');
        const edited = it.edited ? new Date(it.edited) : null;
        return { ...it, id: String(it.id), date, edited: edited && !Number.isNaN(edited.getTime()) ? edited : null, body: cleanBody(it.body, it.url) };
      });
      return { at: Number(raw.at) || 0, disciplines: raw.disciplines, items };
    } catch { return null; }
  }

  const api = { countTitle, subjectsTitle, parseDates, parseFooter, messageId, cleanBody, parseMessages, combine, bodyText, haystack, select, subjects, newOnes, nextSeen, packSeen, pack, unpack };
  globalThis.OrioksPlusTeachers = Object.assign(globalThis.OrioksPlusTeachers || {}, { core: api });
  if (typeof module !== 'undefined') module.exports = api;
})();
