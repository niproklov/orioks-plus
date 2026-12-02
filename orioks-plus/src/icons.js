// Собственные значки расширения. Строятся через DOM, без вставки разметки.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs = {}, ...children) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...children);
    return n;
  };

  // Контуры на поле 24×24.
  const LINE = {
    practice: ['M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z', 'M9 8V5.5A1.5 1.5 0 0 1 10.500 4h3A1.5 1.5 0 0 1 15 5.500V8', 'M3 13h18'],
    study: ['M2 9l10-5 10 5-10 5z', 'M6 11.5V16c0 1.6 2.7 3 6 3s6-1.400 6-3v-4.500', 'M22 9v6'],
    homework: ['M7 4H5.500A1.5 1.5 0 0 0 4 5.500v14A1.5 1.5 0 0 0 5.500 21h13a1.5 1.5 0 0 0 1.500-1.500v-14A1.5 1.5 0 0 0 18.500 4H17', 'M8 2.500h8V6H8z', 'M8.500 13.500l2.500 2.500 4.500-5'],
    portfolio: ['M3 6.500A1.5 1.5 0 0 1 4.500 5H9l2 2.500h8.500A1.5 1.5 0 0 1 21 9v9.500a1.5 1.5 0 0 1-1.500 1.500h-15A1.5 1.5 0 0 1 3 18.500z', 'M12 10.200l1.100 2.2 2.400.350-1.750 1.700.4 2.400-2.150-1.150-2.150 1.150.4-2.400-1.750-1.700 2.400-.350z'],
    projects: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3.600 10.800c.7.550 1 1.200 1 2.200h5.200c0-1 .3-1.650 1-2.200A6 6 0 0 0 12 3z'],
    requests: ['M21 3L3 10.500l7 3 3 7z', 'M10 13.500L21 3'],
    libraries: ['M3 4h4v16H3z', 'M7 4h4v16H7z', 'M13.600 5.300l3.9-1 4 14.9-3.900 1z', 'M3 8h8'],
    help: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M9.500 9.300a2.600 2.600 0 0 1 5.100.700c0 1.8-2.600 2.200-2.600 4', 'M12 17.200v.2'],
    gear: ['M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', 'M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100'],
    link: ['M10 13.500a4 4 0 0 0 6 .400l2.500-2.500a4 4 0 0 0-5.700-5.700L11.500 7', 'M14 10.500a4 4 0 0 0-6-.400l-2.500 2.500a4 4 0 0 0 5.700 5.700L12.500 17'],
    search: ['M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13z', 'M15.500 15.500L21 21'],
    external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
    open: ['M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
    flame: ['M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.200-4 2.500-5 .2 1.700 1 2.600 2 3 .0-3.500.5-6 1.500-9z'],
    download: ['M12 3v12', 'M7 11l5 5 5-5', 'M4 20h16'],
    trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5M14 11v5'],
    copy: ['M9 9h10v11H9z', 'M15 9V4H5v11h4'],
    close: ['M6 6l12 12M18 6L6 18'],
    archive: ['M3 5h18v4H3z', 'M5 9v10h14V9', 'M10 13h4'],
    chevron: ['M6 9l6 6 6-6'],
    list: ['M8 6h13M8 12h13M8 18h13', 'M3.500 6h.5M3.500 12h.5M3.500 18h.5'],
    tiles: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
    news: ['M5 4h11v16H7a2 2 0 0 1-2-2z', 'M16 8h3v10a2 2 0 0 1-2 2', 'M8 8h5M8 12h5M8 16h3'],
    chat: ['M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'],
    user: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4 20c0-4 3.500-6 8-6s8 2 8 6'],
    subject: ['M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z', 'M5 18a2 2 0 0 1 2-2h12'],
    calendar: ['M5 5h14a1.500 1.500 0 0 1 1.500 1.500v12A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500v-12A1.500 1.500 0 0 1 5 5z', 'M3.500 10h17', 'M8 3v4M16 3v4', 'M8 14.500h.2M12 14.500h.2M16 14.500h.2'],
  };

  function icon(name, size = 20) {
    return node('svg', {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: 'op-icon',
    }, ...(LINE[name] || LINE.help).map((d) => node('path', { d })));
  }

  // Знаки на листе файла (поле 48×58, знак занимает область вокруг точки 24,24).
  const GLYPH = {
    image: ['M13 17h22v17H13z', 'M13 31l7-7 5 5 3-3 7 7', 'M28 22h.200'],
    video: ['M13 17h22v17H13z', 'M21 21.500l8 4-8 4z'],
    audio: ['M20 31V19l12-3v12', 'M20 31a3 3 0 1 1-3-3 3 3 0 0 1 3 3z', 'M32 28a3 3 0 1 1-3-3 3 3 0 0 1 3 3z'],
    archive: ['M22 12h4M22 16h4M22 20h4M22 24h4', 'M20 28h8v7h-8z'],
    code: ['M19 19l-6 6.5 6 6.500', 'M29 19l6 6.500-6 6.500', 'M26.500 17l-5 17'],
    notebook: ['M17 15h18v21H17z', 'M13 19h6M13 25.500h6M13 32h6', 'M22 21h9M22 26h9M22 31h5'],
    web: ['M24 14a11.500 11.500 0 1 0 0 23 11.500 11.500 0 0 0 0-23z', 'M12.500 25.500h23', 'M24 14c-8 7-8 16 0 23 8-7 8-16 0-23z'],
    data: ['M18 15c-4 0-1 9-5 10.500 4 1.500 1 10.500 5 10.500', 'M30 15c4 0 1 9 5 10.500-4 1.500-1 10.500-5 10.500'],
    database: ['M14 18c0-5 20-5 20 0s-20 5-20 0z', 'M14 18v15c0 5 20 5 20 0V18', 'M14 25.500c0 5 20 5 20 0'],
    pdf: ['M15 17h18M15 22h18M15 27h12M15 32h15'],
    doc: ['M15 17h18M15 22h18M15 27h18M15 32h10'],
    text: ['M16 18h16', 'M24 18v17'],
    sheet: ['M13 16h22v19H13z', 'M13 22.500h22M13 29h22M21 16v19'],
    slides: ['M13 16h22v15H13z', 'M24 31v6M19 37h10', 'M18 26v-3M24 26v-7M30 26v-5'],
    book: ['M24 19c-3-3-8-3-11-2v17c3-1 8-1 11 2 3-3 8-3 11-2V17c-3-1-8-1-11 2z', 'M24 19v17'],
    math: ['M31 17H17l8 8.500-8 8.500h14'],
    circuit: ['M12 25.500h6l2-5 4 10 4-10 2 5h6', 'M12 25.500v.2M36 25.500v.2'],
    model: ['M24 14l11 6v12l-11 6-11-6V20z', 'M13 20l11 6 11-6M24 26v12'],
    app: ['M24 20a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z', 'M24 13v4M24 34v4M12 25.500h4M32 25.500h4M15.500 17l3 3M29.500 31l3 3M32.500 17l-3 3M18.500 31l-3 3'],
    disk: ['M24 14a11.500 11.500 0 1 0 0 23 11.500 11.500 0 0 0 0-23z', 'M24 22.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
    font: ['M14 36l9-22h2l9 22', 'M18 28h12'],
    other: ['M19 21a5 5 0 0 1 10 1c0 4-5 3.500-5 8', 'M24 35v.2'],
  };

  /** Значок файла: лист с загнутым углом, знак типа и расширение. */
  function fileIcon(category, ext, color, size = 48) {
    const label = String(ext || '').slice(0, 5).toUpperCase();
    const text = node('text', { x: '24', y: '51', 'text-anchor': 'middle', 'font-size': label.length > 4 ? '9' : '10.500', 'font-weight': '700', fill: '#fff', 'font-family': 'Arial, sans-serif' });
    text.textContent = label || '?';
    return node('svg', { viewBox: '0 0 48 58', width: size, height: Math.round(size * 58 / 48), 'aria-hidden': 'true', focusable: 'false', class: 'file-icon', 'data-category': category },
      node('path', { d: 'M6 2h26l12 12v38a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V4a2 2 0 0 1 2-2z', fill: '#fff', stroke: color, 'stroke-width': '2' }),
      node('path', { d: 'M32 2v10a2 2 0 0 0 2 2h10z', fill: color }),
      node('g', { fill: 'none', stroke: color, 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ...(GLYPH[category] || GLYPH.other).map((d) => node('path', { d }))),
      node('path', { d: 'M4 41h40v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z', fill: color }),
      text);
  }

  globalThis.OrioksPlusIcons = { icon, fileIcon, node, GLYPH };
})();
