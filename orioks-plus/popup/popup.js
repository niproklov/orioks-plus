// Окошко значка расширения. Работает без сети: показывает сохранённые копии.
(async () => {
  const C = globalThis.OrioksPlusCore;
  const Theme = globalThis.OrioksPlusTheme;
  const { store, getSettings, readCache, el, dateTitle, stampTitle } = globalThis.OrioksPlus;
  document.getElementById('version').textContent = (globalThis.browser ?? globalThis.chrome).runtime.getManifest().version;

  await getSettings();
  const themes = document.getElementById('themes');
  themes.append(...Theme.THEMES.map((name) => el('button', { type: 'button', 'data-theme': name, onclick: () => Theme.set({ theme: name }) }, Theme.NAMES[name])));
  for (const box of document.querySelectorAll('input[data-key]')) box.onchange = () => Theme.set({ [box.dataset.key]: box.checked });
  Theme.onChange((settings) => {
    for (const button of themes.children) button.setAttribute('aria-pressed', String(button.dataset.theme === settings.theme));
    for (const box of document.querySelectorAll('input[data-key]')) box.checked = settings[box.dataset.key];
  });

  const row = (left, right) => el('div', { class: 'row' }, el('b', {}, left), el('span', {}, right));
  const muted = (text) => el('p', { class: 'muted' }, text);

  const lessons = document.getElementById('lessons');
  const group = (await store.get('manualGroup')) || (await store.get('autoGroup'));
  const entry = group && (await readCache(group));
  const anchor = await store.get('anchor');
  const now = new Date();
  if (!entry || !anchor) lessons.append(muted('Откройте ОРИОКС, чтобы расписание сохранилось.'));
  else {
    const { lessons: all } = entry.schedule;
    let date = now;
    let list = C.withStatus(C.dayLessons(all, now.getDay(), C.weekInfo(now, anchor).cycle), now).filter((l) => l.status !== 'past');
    if (!list.length) {
      const next = C.nextStudyDay(all, now, anchor);
      if (next) ({ date, list } = next);
    }
    lessons.append(muted(`${group}, ${date === now ? 'сегодня' : dateTitle(date)}`),
      ...(list.length ? list.map((l) => row(l.from, `${l.name}, ауд. ${l.room}`)) : [muted('Пар нет.')]),
      muted('Копия от ' + stampTitle(entry.fetchedAt)));
  }

  const scores = document.getElementById('scores');
  const study = await store.get('lastStudy');
  if (!study) scores.append(muted('Откройте «Обучение» в ОРИОКС, чтобы баллы сохранились.'));
  else {
    scores.append(...study.subjects.map((s) => {
      // Копии из прежних версий не содержат points.
      const points = s.points ?? Math.max(s.total, s.nowPoints);
      const line = row(s.nowMax || s.ahead ? `${points}/${s.nowMax}` : '–', s.name);
      if (s.ahead) { line.querySelector('b').className = 'super'; line.title = 'Сейчас: Супер'; }
      return line;
    }), muted('Копия от ' + stampTitle(study.savedAt)));
  }
})();
