const assert = require('node:assert/strict');
const test = require('node:test');
const R = require('../orioks-plus/src/resources-core.js');
const BASE = 'https://orioks.miet.ru/student/ir/';

test('types of ORIOKS resources are grouped', () => {
  const cases = {
    'Рабочая программа дисциплины': 'about', 'Аннотация по дисциплине': 'about', 'Вопросы к промежуточной аттестации': 'control',
    'Онлайн лекция преподавателя': 'online', 'Учебно-методические материалы': 'guides', 'Семестровый план': 'guides',
    'СРС по всей дисциплине': 'tasks', 'Задания к лабораторным занятиям': 'tasks', 'Теоретический материал': 'lecture', 'Нечто новое': 'other',
  };
  for (const [type, category] of Object.entries(cases)) assert.equal(R.category(type), category, type);
});

test('files, services and unsafe addresses', () => {
  const own = R.linkInfo('https://orioks.miet.ru/storage/d/1/abc/%D0%9B%201.pdf', BASE);
  assert.deepEqual([own.file, own.label, own.download, own.action], ['Л 1.pdf', 'pdf', true, 'Открыть']);
  // Атрибут download не действует для другого сайта, поэтому кнопки нет.
  assert.equal(R.linkInfo('https://emirs.miet.ru/upload/a.docx', BASE).download, false);
  assert.deepEqual([R.linkInfo('https://youtu.be/x', BASE).action, R.linkInfo('https://disk.yandex.ru/d/x', BASE).source], ['Смотреть', 'Яндекс Диск']);
  assert.equal(R.linkInfo('https://example.org/page', BASE).action, 'Перейти');
  assert.equal(R.linkInfo('javascript:alert(1)', BASE), null);
  assert.equal(R.linkInfo('', BASE), null);
});

test('search and filter', () => {
  const item = (name, category, author = '') => ({ name, category, type: '', note: '', author, year: '', keywords: '', info: { file: '', source: '' } });
  const sections = [{ id: 'a', items: [item('Лекция 1', 'lecture', 'Иванов'), item('РПД', 'about')] }, { id: 'b', items: [item('Лекция 2', 'lecture')] }];
  assert.equal(R.filterSections(sections, { category: 'lecture' }).length, 2);
  assert.deepEqual(R.filterSections(sections, { query: 'лекция иванов' }).map((s) => s.items.length), [1]);
  assert.deepEqual(R.filterSections(sections, { query: 'нет такого' }), []);
  assert.deepEqual(R.countCategories(sections).map((c) => [c.id, c.count]), [['lecture', 2], ['about', 1]]);
});
