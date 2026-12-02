// Тема и анимации включаются до отрисовки страницы, чтобы не было белой вспышки.
// Источник настроек — chrome.storage, в localStorage лежит копия для мгновенного чтения.
(() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const MIRROR = 'orioksPlus:look';
  const THEMES = ['light', 'soft', 'dark'];
  const NAMES = { soft: 'Мягкая', light: 'Светлая', dark: 'Тёмная' };
  const DEFAULTS = { theme: 'light', anim: true, icons: true, study: true, resources: true, files: true, notify: true, news: true, teachers: true, miet: true };
  const root = document.documentElement;
  const onOrioks = location.hostname === 'orioks.miet.ru';
  const listeners = new Set();

  const clean = (s) => {
    const result = { ...DEFAULTS, ...(s && typeof s === 'object' ? s : {}) };
    // В 0.3 «Мягкая» стояла по умолчанию и сохранялась вместе с другими настройками.
    // Если тему не выбирали явно, она заменяется на новую тему по умолчанию.
    if (!THEMES.includes(result.theme) || (result.theme === 'soft' && !result.themeChosen)) result.theme = DEFAULTS.theme;
    return result;
  };
  let settings = DEFAULTS;
  try { settings = clean(JSON.parse(localStorage.getItem(MIRROR))); } catch { /* настройки по умолчанию */ }

  const transitions = document.createElement('style');
  transitions.textContent = '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }';

  function apply() {
    for (const name of THEMES) root.classList.toggle('op-' + name, settings.theme === name);
    // На miet.ru старая страница не перекрашивается: цвета нужны только окну расширения.
    root.classList.toggle('op-themed', onOrioks);
    root.classList.toggle('op-anim', settings.anim);
    root.classList.toggle('op-fade', !('onpagereveal' in window));
    if (settings.anim && onOrioks) { if (!transitions.isConnected) root.append(transitions); } else transitions.remove();
    for (const fn of listeners) fn(settings);
  }

  function remember() {
    try { localStorage.setItem(MIRROR, JSON.stringify(settings)); } catch { /* копия не обязательна */ }
  }

  async function load() {
    try {
      settings = clean((await ext.storage.local.get('settings')).settings);
      remember();
      apply();
    } catch { /* остаются настройки из копии */ }
    return settings;
  }

  apply();
  const loaded = load();
  try {
    ext.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings) { settings = clean(changes.settings.newValue); remember(); apply(); }
    });
  } catch { /* без синхронизации между вкладками */ }

  // Страницы, которые расширение перестраивает, показываются уже готовыми.
  const rebuilt = (location.pathname === '/student/student' && settings.study) || (location.pathname.startsWith('/personal/files') && settings.files)
    || (location.pathname.startsWith('/notification') && settings.notify) || (location.pathname === '/' && settings.news);
  if (onOrioks && rebuilt) root.classList.add('op-wait');

  globalThis.OrioksPlusTheme = {
    THEMES, NAMES, DEFAULTS,
    loaded,
    settings: () => settings,
    theme: () => settings.theme,
    async set(patch) {
      settings = clean({ ...settings, ...patch, ...('theme' in patch && { themeChosen: true }) });
      remember();
      apply();
      try { await ext.storage.local.set({ settings }); } catch { /* настройка продержится до перезагрузки */ }
    },
    onChange(fn) { listeners.add(fn); fn(settings); },
    /** Перестроенная страница готова к показу. */
    ready() {
      if (!root.classList.contains('op-wait')) return;
      root.classList.remove('op-wait');
      root.classList.add('op-revealed');
    },
  };

  // Полоска сверху показывает, что переход начался.
  if (!onOrioks) return;
  let bar;
  const hide = () => { bar?.remove(); bar = null; };
  addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-method') || a.hasAttribute('data-toggle')) return;
    if (a.origin !== location.origin || a.getAttribute('href').startsWith('#') || a.pathname.startsWith('/storage/')) return;
    hide();
    bar = document.createElement('div');
    bar.className = 'op-progress';
    root.append(bar);
    setTimeout(hide, 8000);
  });
  addEventListener('pageshow', hide);
})();
