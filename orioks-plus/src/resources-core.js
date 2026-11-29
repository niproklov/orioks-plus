// Разбор страницы «Ресурсы» (/student/ir) и отбор материалов. Разбор использует переданный документ.
(() => {
  const F = typeof module !== 'undefined' ? require('./files-core.js') : globalThis.OrioksPlusFiles;
  const text = (v) => String(v || '').replace(/\s+/g, ' ').trim();

  // Типы ресурсов ОРИОКС объединяются в несколько понятных разделов. Порядок — порядок кнопок.
  const CATEGORIES = [
    ['lecture', 'Лекции и теория'], ['online', 'Онлайн-лекции'], ['tasks', 'Задания и СРС'], ['control', 'Контроль'],
    ['guides', 'Методички и литература'], ['about', 'О дисциплине'], ['other', 'Другое'],
  ];
  // Порядок проверок важен: «Учебно-методические материалы» — методичка, а не теория.
  const RULES = [
    ['about', /аннотац|рабочая программа/], ['control', /контрольн|аттестац/], ['online', /онлайн|трансляц/],
    ['guides', /методич|пособи|литератур|технологи|сценарий|план/], ['tasks', /задани|срс|ппз|практическ|лаборатор/],
    ['lecture', /теоретич|лекци/],
  ];
  const category = (type) => RULES.find(([, re]) => re.test(text(type).toLowerCase()))?.[0] || 'other';

  const SERVICES = [
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'video', 'YT', '#c0392b'],
    [/(^|\.)(rutube\.ru)$/, 'RUTUBE', 'video', 'RT', '#2b2f38'],
    [/(^|\.)(vk\.com|vk\.ru|vkvideo\.ru)$/, 'ВКонтакте', 'web', 'VK', '#2563a8'],
    [/(^|\.)zoom\.us$/, 'Zoom', 'video', 'ZOOM', '#1668c7'],
    [/^(disk\.yandex\.[a-z]+|yadi\.sk)$/, 'Яндекс Диск', 'disk', 'ДИСК', '#b0501a'],
    [/^cloud\.mail\.ru$/, 'Облако Mail.ru', 'disk', 'ДИСК', '#2057a7'],
    [/^(drive|docs)\.google\.com$/, 'Google Диск', 'disk', 'ДИСК', '#1e7a3c'],
  ];

  /** Куда ведёт ссылка: файл или внешний сервис, можно ли его скачать кнопкой. null — не веб-адрес. */
  function linkInfo(href, base) {
    const safe = F.safeLink(href, base);
    if (!safe) return null;
    const url = new URL(safe);
    const service = SERVICES.find(([re]) => re.test(url.hostname));
    if (service) {
      const [, title, kind, label, color] = service;
      return { url: safe, source: title, icon: kind, label, color, file: '', download: false, action: kind === 'video' ? 'Смотреть' : 'Перейти' };
    }
    let file = url.pathname.split('/').pop() || '';
    try { file = decodeURIComponent(file); } catch { /* имя остаётся как в адресе */ }
    const type = F.fileType(file);
    const local = url.origin === new URL(base).origin;
    const miet = /(^|\.)miet\.ru$/.test(url.hostname);
    if (!type.ext || /^(html?|php|aspx?)$/.test(type.ext) || (!miet && type.category === 'other')) {
      return { url: safe, source: miet ? '' : url.hostname.replace(/^www\./, ''), icon: 'web', label: 'WEB', color: F.TYPES.web[1], file: '', download: false, action: 'Перейти' };
    }
    return {
      url: safe, source: miet ? '' : url.hostname.replace(/^www\./, ''), icon: type.category, label: type.ext, color: type.color, file,
      // Атрибут download действует только для файлов с того же сайта.
      download: local && url.pathname.startsWith('/storage/'),
      action: 'Открыть',
    };
  }

  /** Описание из всплывающей подсказки ОРИОКС: «<span title="dc:creator">…</span>: значение<br>». */
  function readDetails(html) {
    const result = {};
    if (!html) return result;
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    let key = null;
    for (const node of body.childNodes) {
      if (node.nodeName === 'SPAN' && node.getAttribute('title')) { key = node.getAttribute('title'); result[key] = ''; }
      else if (node.nodeName === 'BR') key = null;
      else if (key) result[key] += node.textContent;
    }
    for (const k of Object.keys(result)) result[k] = text(result[k].replace(/^\s*:/, ''));
    return result;
  }

  const moduleNumber = (title) => Number(/^(\d+)\s*[.)]/.exec(title)?.[1] ?? 999);

  /** Разделы и материалы. null — страница незнакомая; пустой список — ресурсов нет. */
  function parsePage(doc, base) {
    const box = doc.querySelector('.container.margin-top') || doc.body;
    const groups = [...box.querySelectorAll('.list-group')];
    if (!groups.length) return /ИР по дисциплине/.test(box.querySelector('h3')?.textContent || '') ? [] : null;
    let rows = 0;
    const sections = groups.map((group, index) => {
      const head = group.querySelector(':scope > .list-group-item');
      const panel = group.querySelector(':scope > .panel-collapse');
      const items = [...(panel?.querySelectorAll(':scope > div') || [])].map((row) => {
        rows++;
        const a = row.querySelector('a[href]');
        const info = a && linkInfo(a.getAttribute('href'), base);
        const name = text(a?.textContent);
        if (!info || !name) return null;
        const flame = row.querySelector('.glyphicon-fire')?.closest('.label');
        const labels = [...row.querySelectorAll('.label')].filter((l) => l !== flame);
        const details = readDetails(a.getAttribute('data-content'));
        const type = text(labels[labels.length - 1]?.textContent) || details['orioks:type'] || '';
        const note = text(flame?.getAttribute('title') || flame?.getAttribute('data-original-title'));
        return {
          name, info, type, category: category(type),
          // Значок «огонь» и подсказка к нему есть в ОРИОКС; повтор названия не показывается.
          hot: Boolean(flame), note: note.toLowerCase() === name.toLowerCase() ? '' : note,
          hidden: a.classList.contains('text-muted') || /скрыт с сайта/i.test(a.getAttribute('title') || ''),
          author: details['dc:creator'] || '', year: details['dc:date'] || '', unit: details['dc:publisher'] || '', keywords: details['dc:description'] || '',
        };
      }).filter(Boolean);
      const whole = /^science/.test(panel?.id || '');
      return { id: panel?.id || 'section' + index, title: text(head?.textContent) || 'Раздел', whole, items };
    });
    if (rows && !sections.some((s) => s.items.length)) return null;
    // Сначала материалы всей дисциплины, затем модули по номерам (в ОРИОКС они разложены по колонкам).
    return sections.filter((s) => s.items.length)
      .sort((a, b) => b.whole - a.whole || moduleNumber(a.title) - moduleNumber(b.title));
  }

  function filterSections(sections, { query = '', category: wanted = '' } = {}) {
    const words = text(query).toLowerCase().split(' ').filter(Boolean);
    const match = (item) => {
      if (wanted && item.category !== wanted) return false;
      const haystack = [item.name, item.type, item.note, item.author, item.year, item.keywords, item.info.file, item.info.source].join(' ').toLowerCase();
      return words.every((w) => haystack.includes(w));
    };
    return sections.map((s) => ({ ...s, items: s.items.filter(match) })).filter((s) => s.items.length);
  }

  const countCategories = (sections) => CATEGORIES.map(([id, title]) => ({ id, title, count: sections.reduce((n, s) => n + s.items.filter((i) => i.category === id).length, 0) })).filter((c) => c.count);

  const api = { CATEGORIES, category, linkInfo, parsePage, filterSections, countCategories };
  globalThis.OrioksPlusResourcesCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
