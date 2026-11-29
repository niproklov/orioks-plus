// Окно «Ресурсы» на весь экран: материалы дисциплины по разделам, поиск и отбор по видам.
(() => {
  const R = globalThis.OrioksPlusResourcesCore;
  const Theme = globalThis.OrioksPlusTheme;
  const { icon, fileIcon } = globalThis.OrioksPlusIcons;
  const { pageFetch, el } = globalThis.OrioksPlus;
  const { countTitle: filesTitle } = globalThis.OrioksPlusFiles;
  const countTitle = (n) => filesTitle(n).replace(/файл(а|ов)?$/, (_, tail) => 'материал' + (tail || ''));

  const loaded = new Map(); // разобранные страницы, пока открыта вкладка
  let view; // элементы окна создаются при первом открытии
  let current; // что показывается сейчас

  function build() {
    const host = el('div', { id: 'orioks-plus-resources' });
    const shadow = host.attachShadow({ mode: 'open' });
    const title = el('h2', { id: 'title' });
    const total = el('small');
    const search = el('input', { type: 'search', placeholder: 'Поиск по названию, автору, типу', 'aria-label': 'Поиск по материалам', autocomplete: 'off' });
    const chips = el('div', { class: 'chips', role: 'group', 'aria-label': 'Вид материалов' });
    const nav = el('nav', { 'aria-label': 'Разделы' });
    const main = el('main', { tabindex: '-1' });
    const dialog = el('dialog', { 'aria-labelledby': 'title' },
      el('header', {}, el('div', { class: 'title' }, total, title), el('label', { class: 'search' }, icon('search', 18), search),
        el('button', { type: 'button', class: 'close', 'aria-label': 'Закрыть', onclick: () => dialog.close() }, icon('close', 18), el('span', {}, 'Закрыть'))),
      chips, el('div', { class: 'body' }, nav, main));
    shadow.append(el('style', {}, globalThis.OrioksPlusResourcesCss), dialog);
    document.body.append(host);
    search.oninput = () => { current.query = search.value; renderList(); };
    dialog.addEventListener('close', () => {
      document.documentElement.style.overflow = current.overflow;
      // Кнопка могла перерисоваться, пока окно было открыто.
      (current.opener?.isConnected ? current.opener : current.root?.querySelector('[data-res]'))?.focus({ preventScroll: true });
    });
    Theme.onChange((settings) => dialog.classList.toggle('anim', settings.anim));
    view = { dialog, title, total, search, chips, nav, main };
  }

  function card(item) {
    const { info } = item;
    const meta = [item.author, item.year, item.unit, info.source].filter(Boolean).join(' · ');
    return el('li', { class: item.hidden ? 'hidden-item' : '' },
      fileIcon(info.icon, info.label, info.color, 40),
      el('div', { class: 'about' },
        el('a', { class: 'name', href: info.url, target: '_blank', rel: 'noopener', title: item.keywords ? `Ключевые слова: ${item.keywords}` : false }, item.name),
        el('div', { class: 'tags' }, item.type && el('span', { class: 'tag ' + item.category }, item.type), item.hidden && el('span', { class: 'tag' }, 'скрыт с сайта')),
        meta && el('div', { class: 'meta' }, meta),
        item.hot && el('div', { class: 'note' }, el('span', { class: 'flame', title: 'Отмечено в ОРИОКС значком «огонь»' }, icon('flame', 15)), item.note && el('span', {}, item.note))),
      el('div', { class: 'actions' },
        el('a', { class: 'act open', href: info.url, target: '_blank', rel: 'noopener', 'aria-label': `${info.action}: ${item.name}` }, icon(info.action === 'Открыть' ? 'open' : 'external', 15), info.action),
        // Атрибут download: файл сохраняется, а не открывается.
        info.download && el('a', { class: 'act download', href: info.url, download: info.file, 'aria-label': `Скачать: ${item.name}` }, icon('download', 15), 'Скачать')));
  }

  function message(...content) {
    view.nav.replaceChildren();
    view.main.replaceChildren(el('div', { class: 'state', role: 'status' }, content));
  }

  function renderChips() {
    const sections = current.sections || [];
    const all = sections.reduce((n, s) => n + s.items.length, 0);
    const chip = (id, label, count) => el('button', {
      type: 'button', class: 'chip', 'data-category': id, 'aria-pressed': String(current.category === id),
      onclick: () => {
        current.category = current.category === id ? '' : id;
        for (const b of view.chips.children) b.setAttribute('aria-pressed', String(b.dataset.category === current.category));
        renderList();
      },
    }, label, el('small', {}, String(count)));
    const found = R.countCategories(sections);
    view.chips.replaceChildren(...(found.length > 1 ? [chip('', 'Все', all), ...found.map((c) => chip(c.id, c.title, c.count))] : []));
    view.chips.hidden = found.length < 2;
    view.total.textContent = all ? `Ресурсы · ${countTitle(all)}` : 'Ресурсы';
  }

  function renderList() {
    if (!current.sections) return;
    if (!current.sections.length) return message('Преподаватель пока не добавил материалы по этой дисциплине.');
    const sections = R.filterSections(current.sections, current);
    if (!sections.length) return message('Ничего не найдено. Измените запрос или выберите «Все».');
    const nodes = sections.map((s) => el('section', { 'data-id': s.id },
      el('h3', {}, s.whole ? 'Вся дисциплина' : s.title, el('small', {}, countTitle(s.items.length))),
      el('ul', {}, s.items.map(card))));
    view.nav.replaceChildren(...sections.map((s, i) => el('button', {
      type: 'button', onclick: () => nodes[i].scrollIntoView({ block: 'start' }),
    }, el('span', {}, s.whole ? 'Вся дисциплина' : s.title), el('small', {}, String(s.items.length)))));
    view.main.replaceChildren(...nodes);
    view.main.scrollTop = 0;
  }

  async function load() {
    const request = current;
    request.sections = null;
    renderChips();
    message(el('div', { class: 'spinner' }), 'Загружаю материалы…');
    try {
      let sections = loaded.get(request.url);
      if (!sections) {
        const response = await pageFetch(request.url, { credentials: 'same-origin' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        sections = R.parsePage(doc, new URL(request.url, location.origin).href);
        if (!sections) throw new Error('незнакомая страница');
        if (sections.length) loaded.set(request.url, sections);
      }
      if (request !== current) return; // уже открыт другой предмет
      request.sections = sections;
      renderChips();
      renderList();
    } catch (error) {
      if (request !== current) return;
      console.warn('[Orioks Plus] ресурсы не загрузились:', error);
      message(el('p', {}, 'Не удалось показать материалы в этом окне.'), el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'act', onclick: load }, 'Повторить'),
        el('a', { class: 'act', href: request.url, target: '_blank', rel: 'noopener' }, icon('external', 15), 'Открыть страницу ресурсов')));
    }
  }

  function open({ title, url, opener }) {
    if (!view) build();
    if (view.dialog.open) return;
    current = { url, opener, root: opener?.getRootNode(), query: '', category: '', sections: null, overflow: document.documentElement.style.overflow };
    view.title.textContent = title;
    view.search.value = '';
    document.documentElement.style.overflow = 'hidden';
    view.dialog.showModal();
    view.search.focus();
    load();
  }

  globalThis.OrioksPlusResources = { open };
})();
