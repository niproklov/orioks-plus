// Меню ОРИОКС: значки вместо надписей, у открытого раздела — значок с подписью.
(() => {
  const Theme = globalThis.OrioksPlusTheme;
  const { icon } = globalThis.OrioksPlusIcons;

  const SECTIONS = [
    { icon: 'practice', paths: ['/student/practice'] },
    { icon: 'study', paths: ['/student/student', '/student/ir', '/student/news'] },
    { icon: 'homework', paths: ['/student/homework'] },
    { icon: 'portfolio', paths: ['/portfolio', '/activity', '/sport'] },
    { icon: 'projects', paths: ['/social/project_work'] },
    { icon: 'requests', paths: ['/request'] },
    { icon: 'libraries', paths: ['/other/libraries'] },
    { icon: 'help', paths: ['/ai-assistant'] },
  ];
  const within = (path, prefix) => path === prefix || path.startsWith(prefix + '/') || (prefix === '/sport' && path.startsWith('/sport'));
  const pathOf = (a) => { try { return new URL(a.getAttribute('href'), location.origin).pathname; } catch { return ''; } };

  for (const item of document.querySelectorAll('.navbar .navbar-nav:not(.navbar-right) > li')) {
    const link = item.querySelector(':scope > a');
    if (!link || link.classList.contains('op-nav')) continue;
    // Раздел узнаётся по адресам, а не по надписям: у выпадающих меню — по их пунктам.
    const paths = [link, ...item.querySelectorAll('.dropdown-menu a')].filter((a) => !['#', '/', null].includes(a.getAttribute('href'))).map(pathOf);
    const section = SECTIONS.find((s) => paths.some((p) => s.paths.some((prefix) => within(p, prefix))));
    if (!section) continue; // незнакомый пункт остаётся с надписью
    const textNodes = [...link.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    const label = textNodes.map((n) => n.textContent.trim()).join(' ');
    if (!label) continue;
    const span = document.createElement('span');
    span.className = 'op-label';
    textNodes[0].before(span);
    span.append(...textNodes);
    span.before(icon(section.icon, 22));
    link.classList.add('op-nav');
    link.dataset.opLabel = label;
    if (item.classList.contains('active') || section.paths.some((prefix) => within(location.pathname, prefix))) {
      item.classList.add('op-current');
      link.setAttribute('aria-current', 'page');
    }
  }

  // Подсказка при наведении нужна только там, где надпись скрыта.
  Theme.onChange((settings) => {
    document.documentElement.classList.toggle('op-icons', settings.icons);
    for (const link of document.querySelectorAll('.navbar a.op-nav')) {
      if (settings.icons && !link.parentElement.classList.contains('op-current')) link.title = link.dataset.opLabel;
      else link.removeAttribute('title');
    }
  });
})();
