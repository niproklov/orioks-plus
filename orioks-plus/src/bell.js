// Кнопка «Архив» внизу окна колокольчика: ведёт на главную, где собраны все новости.
(() => {
  const { icon } = globalThis.OrioksPlusIcons;
  const { el } = globalThis.OrioksPlus;
  const menu = document.querySelector('.navbar .notifications-list')?.closest('.dropdown-menu');
  if (!menu || menu.querySelector('.op-archive')) return;
  menu.append(el('div', { class: 'op-archive-row' }, el('a', { class: 'op-archive', href: '/#archive' }, icon('archive', 18), el('span', {}, 'Архив'))));
})();
