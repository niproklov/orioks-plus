// Общее для всех частей расширения: хранилище, настройки, запросы к miet.ru, создание элементов.
(() => {
  const API = 'https://miet.ru/schedule';
  const TTL = 6 * 3600e3;
  const INDEX_TTL = 7 * 24 * 3600e3; // расписание всех преподавателей обновляется раз в неделю
  const ext = globalThis.browser ?? globalThis.chrome;

  const store = {
    async get(key) { try { return (await ext.storage.local.get(key))[key]; } catch { return undefined; } },
    async set(key, value) { try { await ext.storage.local.set({ [key]: value }); } catch { /* без сохранения */ } },
  };

  const getSettings = () => globalThis.OrioksPlusTheme.loaded;

  // В Firefox запросы «от имени страницы» (с её cookie) выполняются через content.fetch.
  const pageFetch = (path, init) => {
    const url = new URL(path, location.origin).href;
    if (typeof globalThis.content?.fetch !== 'function') return fetch(url, init);
    // Параметры копируются в окружение страницы, иначе Firefox не даст их прочитать.
    return globalThis.content.fetch(url, init && typeof globalThis.cloneInto === 'function' ? globalThis.cloneInto(init, globalThis.content) : init);
  };

  async function request(path, method = 'GET') {
    const res = await fetch(API + path, { method, credentials: 'omit', signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  const readCache = (group) => store.get('cache:' + group);

  async function fetchSchedule(group) {
    const schedule = globalThis.OrioksPlusCore.parseData(await request('/data?group=' + encodeURIComponent(group), 'POST'));
    if (!schedule) throw new Error('format');
    const entry = { schedule, fetchedAt: Date.now() };
    await store.set('cache:' + group, entry);
    return entry;
  }

  /** Свежая копия, а если сеть недоступна — сохранённая с пометкой stale. */
  async function getSchedule(group, force = false) {
    const cached = await readCache(group);
    if (!force && cached && Date.now() - cached.fetchedAt < TTL) return cached;
    try { return await fetchSchedule(group); } catch { return cached ? { ...cached, stale: true } : null; }
  }

  async function getGroups() {
    try {
      const list = await request('/groups');
      if (!Array.isArray(list)) throw new Error('format');
      const groups = list.filter((g) => typeof g === 'string').sort((a, b) => a.localeCompare(b, 'ru'));
      await store.set('groups', groups);
      return groups;
    } catch { return (await store.get('groups')) || null; }
  }

  /**
   * Скачивает расписание всех групп и собирает индекс по преподавателям. Сохраняется только он:
   * копии расписаний групп в хранилище не пишутся. Если загрузилась меньше половины групп,
   * прежний индекс остаётся как есть.
   */
  async function buildTeacherIndex(onProgress, concurrency = 4) {
    const Core = globalThis.OrioksPlusCore;
    const groups = (await getGroups()) || [];
    if (!groups.length) throw new Error('groups');
    const entries = [];
    let next = 0, done = 0, failed = 0;
    const load = async (group) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const schedule = Core.parseData(await request('/data?group=' + encodeURIComponent(group), 'POST'));
          if (schedule) { entries.push({ group, lessons: schedule.lessons }); return; }
        } catch { /* вторая попытка */ }
      }
      failed++;
    };
    const worker = async () => {
      while (next < groups.length) {
        await load(groups[next++]);
        done++;
        onProgress?.({ done, total: groups.length, failed, entries });
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
    if (entries.length * 2 < groups.length) throw new Error('too many failures');
    const index = { ...Core.buildIndex(entries), total: groups.length, failed };
    await store.set('teachersIndex', index);
    return index;
  }

  const readTeacherIndex = () => store.get('teachersIndex');

  function readGroup(doc) {
    const select = doc.querySelector('select[name="student_id"]');
    if (!select) return null;
    const option = select.querySelector('option[selected]') || select.options[select.selectedIndex];
    return globalThis.OrioksPlusCore.groupFromOption(option?.textContent);
  }

  function readWeek(doc) {
    for (const li of doc.querySelectorAll('.navbar li')) {
      const parsed = globalThis.OrioksPlusCore.parseWeekText(li.textContent);
      if (parsed) return parsed;
    }
    return null;
  }

  /** Запоминает группу и учебную неделю с открытой страницы ОРИОКС. */
  async function syncOrioksPage() {
    const group = readGroup(document);
    if (group) await store.set('autoGroup', group);
    const week = readWeek(document);
    const today = new Date();
    // В воскресенье не перезаписываем уже известную неделю: оно на стыке недель.
    if (week && (today.getDay() !== 0 || (await store.get('anchor'))?.week == null)) {
      await store.set('anchor', globalThis.OrioksPlusCore.makeAnchor(week, today));
    }
    return { group, week };
  }

  /** Группа из ОРИОКС, даже если открыта страница без списка учётных записей. */
  async function findAutoGroup() {
    const saved = await store.get('autoGroup');
    if (saved || location.hostname !== 'orioks.miet.ru') return saved || null;
    try {
      const res = await pageFetch('/student/student', { credentials: 'same-origin' });
      const group = readGroup(new DOMParser().parseFromString(await res.text(), 'text/html'));
      if (group) await store.set('autoGroup', group);
      return group;
    } catch { return null; }
  }

  /** Данные вставляются только как текст, разметка из ответов сервера не исполняется. */
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key.startsWith('on')) node[key] = value;
      else if (value !== undefined && value !== null && value !== false) node.setAttribute(key, value === true ? '' : value);
    }
    node.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
    return node;
  }

  const dateTitle = (d) => `${globalThis.OrioksPlusCore.DAY_NAMES[d.getDay()]}, ${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}`;
  const stampTitle = (t) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const lessonKind = (type) => {
    const t = (type || '').toLowerCase();
    return t.startsWith('лек') ? 'lec' : t.startsWith('лаб') ? 'lab' : t.startsWith('пр') ? 'pr' : '';
  };

  globalThis.OrioksPlus = { API, TTL, INDEX_TTL, buildTeacherIndex, readTeacherIndex, store, getSettings, pageFetch, request, readCache, fetchSchedule, getSchedule, getGroups, readWeek, syncOrioksPage, findAutoGroup, el, dateTitle, stampTitle, lessonKind };
})();
