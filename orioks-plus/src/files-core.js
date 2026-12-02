// Разбор списка «Личных файлов»: даты, типы по расширению, группы по месяцам и учебным неделям. Без DOM.
(() => {
  // Цвета выбраны так, чтобы белая подпись на значке оставалась читаемой.
  const TYPES = {
    image: ['Изображение', '#1f8a70', 'png jpg jpeg jfif gif bmp webp svg tif tiff ico heic heif avif psd xcf kra ai eps raw cr2 nef dng'],
    video: ['Видео', '#8e44ad', 'mp4 mkv avi mov webm wmv flv m4v mpg mpeg 3gp ogv m2ts vob srt vtt'],
    audio: ['Аудио', '#c2417c', 'mp3 wav flac ogg oga m4a aac wma opus mid midi aiff amr'],
    archive: ['Архив', '#a0651a', 'zip rar 7z tar gz tgz bz2 tbz2 xz txz zst lz lzma cab arj z'],
    notebook: ['Блокнот', '#c65f10', 'ipynb nb mlx rmd qmd'],
    code: ['Код', '#2563a8', 'c h cpp cc cxx hpp hh hxx cs java kt kts py pyw pyi js mjs cjs ts jsx tsx go rs rb php swift m mm r jl lua pl pm sh bash zsh bat cmd ps1 asm s nasm v vh sv vhd vhdl hs scala dart f f90 f95 pas dpr lisp clj ex exs erl zig nim vb vbs sol glsl hlsl shader cu cuh cmake make mk gradle proto ino'],
    web: ['Веб', '#0f7c8c', 'html htm xhtml css scss sass less vue svelte xml xsl xsd wasm url'],
    data: ['Данные и настройки', '#52606d', 'json jsonl yaml yml toml ini cfg conf env properties lock hdf5 h5 parquet npy npz pkl pickle'],
    database: ['База данных', '#6d4c9f', 'sql db db3 sqlite sqlite3 mdb accdb dump bak dbf frm ibd'],
    pdf: ['PDF', '#c0392b', 'pdf'],
    doc: ['Документ', '#2057a7', 'doc docx docm dot dotx odt rtf pages wps'],
    sheet: ['Таблица', '#1e7a3c', 'xls xlsx xlsm xlsb xltx ods csv tsv numbers'],
    slides: ['Презентация', '#c4501c', 'ppt pptx pptm pps ppsx odp key'],
    text: ['Текст', '#5f6b7a', 'txt md markdown rst log tex bib sty cls nfo readme'],
    book: ['Книга', '#7a5230', 'epub fb2 djvu djv mobi azw azw3 chm'],
    math: ['Математика', '#9b2d5c', 'mat mcd xmcd mcdx sce sci slx mdl mlapp ggb mw nbp sav dta sas'],
    circuit: ['Схема', '#1c7c4a', 'ms7 ms8 ms9 ms10 ms11 ms12 ms13 ms14 ewprj circ asc cir net sp spice sch schdoc pcb pcbdoc brd kicad_pcb kicad_sch dsn pdsprj qpf qsf bdf gbr lay6 vi'],
    model: ['Чертёж или 3D-модель', '#37677d', 'dwg dxf stl obj step stp iges igs blend fbx 3ds max gltf glb ply skp f3d ipt iam sldprt sldasm cdw frw m3d a3d'],
    app: ['Программа', '#4a4f57', 'exe msi apk aab ipa jar war class dll so o a lib bin appimage deb rpm app com scr'],
    disk: ['Образ диска', '#455a8a', 'iso img dmg vhd vhdx vmdk vdi ova qcow2'],
    font: ['Шрифт', '#6b5b95', 'ttf otf woff woff2 eot fon'],
    other: ['Файл', '#6a7480', ''],
  };
  const BY_EXT = new Map();
  for (const [category, [, , list]] of Object.entries(TYPES)) {
    for (const ext of list.split(' ').filter(Boolean)) if (!BY_EXT.has(ext)) BY_EXT.set(ext, category);
  }

  /** Расширение и тип файла по имени. */
  function fileType(name) {
    const clean = String(name || '').trim().toLowerCase();
    const dot = clean.lastIndexOf('.');
    const ext = dot >= 0 && dot < clean.length - 1 && clean.length - dot <= 12 && !/\s/.test(clean.slice(dot)) ? clean.slice(dot + 1) : '';
    const category = BY_EXT.get(ext) || 'other';
    const [title, color] = TYPES[category];
    return { ext, category, title, color };
  }

  const MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTH_OF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  /** «28 нояб. 2026 г., 10:28:17» или «28.11.2026 10:28» -> Date; иначе null. */
  function parseDate(text) {
    const t = String(text || '').trim().toLowerCase();
    let m = /^(\d{1,2})\s+([а-яё]+)\.?\s+(\d{4})(?:\s*г\.?)?(?:,?\s+(?:в\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
    let day, month, year, rest;
    if (m) {
      const word = m[2];
      // «ма» — это май; март проверяется раньше.
      month = word.startsWith('мар') ? 2 : MONTHS.findIndex((p) => word.startsWith(p));
      [day, year, rest] = [Number(m[1]), Number(m[3]), m.slice(4)];
    } else {
      m = /^(\d{1,2})[.\-](\d{1,2})[.\-](\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
      if (!m) return null;
      [day, month, year, rest] = [Number(m[1]), Number(m[2]) - 1, Number(m[3]), m.slice(4)];
    }
    if (month < 0 || month > 11) return null;
    const date = new Date(year, month, day, Number(rest[0] || 0), Number(rest[1] || 0), Number(rest[2] || 0));
    return date.getMonth() === month ? date : null;
  }

  const monday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const countTitle = (n) => `${n} ${plural(n, 'файл', 'файла', 'файлов')}`;

  /** Даты начала семестров из ОРИОКС («31-08-2026») -> отсортированные Date. */
  function semesterStarts(sems) {
    return (Array.isArray(sems) ? sems : [])
      .map((s) => /^(\d{2})-(\d{2})-(\d{4})$/.exec(s?.start || s?.date_start || ''))
      .filter(Boolean)
      .map((m) => new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])))
      .sort((a, b) => a - b);
  }

  const academicYear = (d) => (d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1);

  /** Курс, семестр и учебная неделя на дату. Без дат семестров — null. */
  function studyPosition(date, starts) {
    if (!starts.length) return null;
    const first = academicYear(starts[0]);
    const start = starts.filter((s) => monday(s) <= date).pop();
    if (!start) return { course: null, half: null, week: null, start: null };
    // Целые дни без влияния часовых поясов.
    const days = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(monday(start).getFullYear(), monday(start).getMonth(), monday(start).getDate())) / 864e5);
    const week = Math.floor(days / 7) + 1;
    return { course: academicYear(start) - first + 1, half: start.getMonth() >= 6 ? 1 : 2, week: week <= 23 ? week : null, start };
  }

  const newestFirst = (files) => [...files].sort((a, b) => (b.date?.getTime() ?? -1) - (a.date?.getTime() ?? -1));

  function collect(files, keyOf) {
    const groups = new Map();
    for (const file of files) {
      const { key, ...info } = keyOf(file);
      if (!groups.has(key)) groups.set(key, { key, ...info, files: [] });
      groups.get(key).files.push(file);
    }
    return [...groups.values()];
  }

  const byMonths = (files) => collect(newestFirst(files), (f) => (f.date
    ? { key: `${f.date.getFullYear()}-${f.date.getMonth()}`, title: `${MONTH_NAMES[f.date.getMonth()]} ${f.date.getFullYear()}` }
    : { key: 'none', title: 'Дата неизвестна' }));

  const dayMonth = (d) => `${d.getDate()} ${MONTH_OF[d.getMonth()]}`;
  function weekRange(date) {
    const a = monday(date);
    const b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6);
    return a.getMonth() === b.getMonth() ? `${a.getDate()}–${dayMonth(b)}` : `${dayMonth(a)} – ${dayMonth(b)}`;
  }

  /** Разделы «курс и семестр», внутри — учебные недели. */
  function byWeeks(files, starts) {
    const sections = collect(newestFirst(files), (f) => {
      const p = f.date && studyPosition(f.date, starts);
      if (!p) return { key: 'none', title: 'Дата неизвестна' };
      if (p.course === null) return { key: 'before', title: 'До начала учёбы' };
      return { key: `${p.course}-${p.half}`, title: `${p.course} курс · ${p.half} семестр` };
    });
    return sections.map((section) => ({
      ...section,
      weeks: collect(section.files, (f) => {
        const p = f.date && studyPosition(f.date, starts);
        if (!p || p.course === null) return { key: 'all', title: '' };
        if (p.week === null) return { key: 'after', title: 'После учебных недель' };
        return { key: String(p.week), title: `Неделя ${p.week} · ${weekRange(f.date)}` };
      }),
    }));
  }

  /** Адрес файла в виде, который можно вставить куда угодно; пропускаются только веб-адреса. */
  function safeLink(raw, base) {
    const text = String(raw || '').trim();
    if (!text) return '';
    try {
      const url = new URL(text, base);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch { return ''; }
  }

  // ---------- Поиск ----------
  const fold = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const queryWords = (query) => fold(query).split(/\s+/).filter(Boolean);

  /** Каждое слово запроса должно встретиться в названии файла (где угодно, в том числе в расширении); ё и е не различаются. */
  function matches(name, query) {
    const q = queryWords(query);
    if (!q.length) return true;
    const text = fold(name);
    return q.every((w) => text.includes(w));
  }

  /** Названия файлов, подходящие под запрос, в прежнем порядке. */
  const search = (files, query) => (queryWords(query).length ? files.filter((f) => matches(f.name, query)) : files);

  /** Название отрезками; hit: true у найденной части. Склеенные отрезки дают исходную строку без потерь. */
  function highlight(name, query) {
    const text = String(name);
    const q = queryWords(query);
    const low = fold(text);
    if (!q.length || low.length !== text.length) return [{ text, hit: false }];
    const marked = new Array(text.length).fill(false);
    for (const w of q) for (let at = low.indexOf(w); at !== -1; at = low.indexOf(w, at + 1)) marked.fill(true, at, at + w.length);
    const parts = [];
    for (let i = 0; i < text.length; i++) {
      const last = parts[parts.length - 1];
      if (last && last.hit === marked[i]) last.text += text[i];
      else parts.push({ text: text[i], hit: marked[i] });
    }
    return parts.length ? parts : [{ text, hit: false }];
  }

  const api = { TYPES, matches, search, highlight, fileType, parseDate, semesterStarts, studyPosition, byMonths, byWeeks, newestFirst, countTitle, safeLink, weekRange, academicYear, MONTH_NAMES };
  globalThis.OrioksPlusFiles = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
