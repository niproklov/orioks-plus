const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../orioks-plus/src/teachers-core.js');

const base = 'https://orioks.miet.ru/student/news/index';
const row = (o = {}) => ({
  title: ' Контрольная работа  7.12.2026 ', href: '/student/news/view?id=47020', base,
  datesText: 'Дата публикации: 26.11.2026 11:46            , Дата изменения: 27.11.2026 18:06',
  footerText: ' Автор: Киселев Д.В.   Комментариев: 2 ',
  blocks: [[{ text: 'Уважаемые студенты!' }], [{ text: '  ' }], [{ text: '7 декабря ' }, { text: 'ссылка', href: '/files/a b' }, { text: ' в понедельник' }]], ...o,
});
const subj = { id: 292281, name: 'Базы данных' };

test('dates and footer', () => {
  const d = T.parseDates('Дата публикации: 26.11.2026 11:46 , Дата изменения: 27.11.2026 18:06');
  assert.equal(d.publishedText, '26.11.2026 11:46'); assert.equal(d.published.getHours(), 11); assert.equal(d.edited.getDate(), 27);
  const only = T.parseDates('Дата публикации: 16.11.2026 17:27');
  assert.equal(only.edited, null); assert.equal(only.editedText, '');
  assert.equal(T.parseDates('что-то другое').published, null);
  assert.deepEqual(T.parseFooter('Автор: Федоров П.А. Комментариев: 0'), { author: 'Федоров П.А.', comments: 0 });
  assert.deepEqual(T.parseFooter('нет подписи'), { author: '', comments: 0 });
});

test('message id', () => {
  assert.equal(T.messageId('/student/news/view?id=47020'), '47020');
  assert.equal(T.messageId('/student/news/view?x=1&id=5'), '5');
  assert.equal(T.messageId('/main/view-news/834'), '');
});

test('parseMessages keeps the whole message', () => {
  const [m] = T.parseMessages([row()], subj);
  assert.equal(m.id, '47020'); assert.equal(m.title, 'Контрольная работа 7.12.2026');
  assert.equal(m.subject, 'Базы данных'); assert.equal(m.subjectId, '292281'); assert.equal(m.author, 'Киселев Д.В.'); assert.equal(m.comments, 2);
  assert.equal(m.url, 'https://orioks.miet.ru/student/news/view?id=47020'); assert.equal(m.edited.getDate(), 27);
  assert.equal(m.body.length, 2);
  assert.deepEqual(m.body[1].map((p) => p.text), ['7 декабря ', 'ссылка', ' в понедельник']);
  assert.equal(m.body[1][1].href, 'https://orioks.miet.ru/files/a%20b');
});

test('unsafe links and broken rows are dropped', () => {
  const [m] = T.parseMessages([row({ blocks: [[{ text: 'x', href: 'javascript:alert(1)' }]] })], subj);
  assert.deepEqual(m.body, [[{ text: 'x' }]]);
  assert.deepEqual(T.parseMessages([row({ title: '' }), row({ datesText: 'нет' }), row({ href: 'javascript:1' }), null], subj), []);
});

test('combine removes duplicates and sorts newest first', () => {
  const a = T.parseMessages([row({ href: '/student/news/view?id=1', datesText: 'Дата публикации: 01.11.2026 10:00' })], subj);
  const b = T.parseMessages([row({ href: '/student/news/view?id=2', datesText: 'Дата публикации: 02.11.2026 10:00' }), row({ href: '/student/news/view?id=1', datesText: 'Дата публикации: 01.11.2026 10:00' })], { id: 2, name: 'Другой' });
  assert.deepEqual(T.combine([a, b]).map((x) => x.id), ['2', '1']);
});

const items = T.combine([
  T.parseMessages([row(), row({ title: 'л.р. 8', href: '/student/news/view?id=46831', datesText: 'Дата публикации: 16.11.2026 17:27', footerText: 'Автор: Федоров П.А. Комментариев: 0', blocks: [[{ text: 'Ссылка на файл в Google Диске' }]] })], subj),
  T.parseMessages([row({ title: 'Перенос занятий', href: '/student/news/view?id=47001', datesText: 'Дата публикации: 20.11.2026 09:00', footerText: 'Автор: Петров О.В. Комментариев: 0', blocks: [[{ text: 'Занятие переносится на пятницу' }]] })], { id: 292284, name: 'Основы цифровой схемотехники' }),
]);

test('search covers title, text, subject and author', () => {
  const ids = (q, o = {}) => T.select(items, { query: q, ...o }).map((x) => x.id);
  assert.deepEqual(ids(''), ['47020', '47001', '46831']);
  assert.deepEqual(ids('перенос'), ['47001']);
  assert.deepEqual(ids('пятниц'), ['47001'], 'по тексту');
  assert.deepEqual(ids('google'), ['46831']);
  assert.deepEqual(ids('схемотех'), ['47001'], 'по предмету');
  assert.deepEqual(ids('киселев'), ['47020'], 'по автору');
  assert.deepEqual(ids('контрольная декабря'), ['47020'], 'слова из заголовка и текста вместе');
  assert.deepEqual(ids('нет такого'), []);
});

test('filters: new and subject', () => {
  const seen = new Set(['46831']);
  assert.deepEqual(T.select(items, { filter: 'new', seen }).map((x) => x.id), ['47020', '47001']);
  assert.deepEqual(T.select(items, { subjectId: '292284' }).map((x) => x.id), ['47001']);
  assert.deepEqual(T.select(items, { subjectId: '292284', filter: 'new', seen: new Set(['47001']) }), []);
  assert.deepEqual(T.newOnes(items, seen).map((x) => x.id), ['47020', '47001']);
});

test('subject list', () => {
  const s = T.subjects(items, [{ id: 292281 }, { id: 292284 }, { id: 1 }, { id: 2 }, { id: 3 }]);
  assert.deepEqual(s.withMessages.map((x) => [x.name, x.count]), [['Базы данных', 2], ['Основы цифровой схемотехники', 1]]);
  assert.equal(s.empty, 3);
});

test('first run counts everything as seen', () => {
  const first = T.nextSeen(undefined, items);
  assert.equal(first.baseline, true); assert.equal(first.seen.size, 3); assert.equal(T.newOnes(items, first.seen).length, 0);
  const later = T.nextSeen(['46831'], items);
  assert.equal(later.baseline, false); assert.deepEqual(T.newOnes(items, later.seen).map((x) => x.id), ['47020', '47001']);
});

test('seen list is limited and keeps the newest', () => {
  const seen = new Set(['47020', '46831', 'old-1', 'old-2']);
  assert.deepEqual(T.packSeen(seen, items, 3), ['47020', '46831', 'old-1']);
});

test('pack and unpack survive storage', () => {
  const raw = JSON.parse(JSON.stringify(T.pack(items, [{ id: 292281, name: 'Базы данных' }])));
  const back = T.unpack(raw);
  assert.equal(back.items.length, 3); assert.ok(back.items[0].date instanceof Date); assert.equal(back.items[0].date.getTime(), items[0].date.getTime());
  assert.equal(back.items[0].edited.getTime(), items[0].edited.getTime()); assert.equal(back.items[2].edited, null);
  assert.deepEqual(back.items[0].body, items[0].body); assert.equal(back.disciplines[0].id, '292281');
  assert.equal(T.unpack(null), null); assert.equal(T.unpack({ items: [{ title: 'x', date: 'bad', url: 'https://a.b' }], disciplines: [] }), null);
  assert.equal(T.unpack({ items: [{ title: 'x', date: '2026-11-01T10:00:00Z', url: 'javascript:1' }], disciplines: [] }), null);
});

test('plurals', () => {
  assert.equal(T.countTitle(1), '1 сообщение'); assert.equal(T.countTitle(2), '2 сообщения'); assert.equal(T.countTitle(5), '5 сообщений'); assert.equal(T.countTitle(11), '11 сообщений');
  assert.equal(T.subjectsTitle(5), '5 предметов');
});
