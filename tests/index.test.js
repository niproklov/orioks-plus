const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../orioks-plus/src/schedule-core.js');
const raw = require('./data.json');

const lesson = (o) => ({ day: 1, cycle: 0, pair: 2, from: '10:30', to: '11:50', name: 'Алгебра', type: 'Лек', room: '3104', teacher: 'Иванов И. И.', teacherFull: 'Иванов Иван Иванович', ...o });
const entries = [
  { group: 'ПМ-31', lessons: [lesson(), lesson({ pair: 3, from: '12:00', to: '13:20', name: 'Анализ', teacherFull: 'Ёлкина Анна Петровна', teacher: 'Ёлкина А. П.' })] },
  { group: 'ИВТ-21', lessons: [lesson(), lesson({ room: '4206' }), lesson({ teacher: '', teacherFull: '' })] },
  { group: 'АА-11', lessons: [lesson({ teacherFull: 'Иванова Анна Сергеевна', teacher: 'Иванова А. С.' })] },
];
const index = () => C.prepareIndex(JSON.parse(JSON.stringify(C.buildIndex(entries, 1000))));

test('pair label', () => {
  assert.equal(C.pairLabel({ pair: 4, count: 1 }), '4');
  assert.equal(C.pairLabel({ pair: 1, count: 6 }), '1–6');
  assert.equal(C.pairLabel({ count: 1 }), '');
  assert.equal(C.pairLabel({ pair: null }), '');
  const merged = C.dayLessons(C.parseData(raw).lessons, 2, 1);
  assert.equal(C.pairLabel(merged[0]), '1–6');
});

test('index merges groups with one lesson and skips lessons without a teacher', () => {
  const raw = C.buildIndex(entries, 1000);
  assert.equal(raw.groups, 3);
  const ivanov = raw.teachers.find((t) => t.n === 'Иванов Иван Иванович');
  assert.equal(ivanov.l.length, 2);
  const shared = ivanov.l.find((r) => r[7] === '3104');
  assert.deepEqual(shared[8], ['ИВТ-21', 'ПМ-31']);
  assert.equal(raw.teachers.length, 3);
});

test('search by surname prefix, е = ё, initials', () => {
  const i = index();
  const names = (q) => C.searchTeachers(i, q).items.map((t) => t.n);
  assert.deepEqual(names('иван'), ['Иванов Иван Иванович', 'Иванова Анна Сергеевна']);
  assert.deepEqual(names('ИВАНОВА'), ['Иванова Анна Сергеевна']);
  assert.deepEqual(names('елкина'), ['Ёлкина Анна Петровна']);
  assert.deepEqual(names('ёлк'), ['Ёлкина Анна Петровна']);
  assert.deepEqual(names('иванов и'), ['Иванов Иван Иванович']);
  assert.deepEqual(names('иванов и. и.'), ['Иванов Иван Иванович']);
  assert.deepEqual(names('ванов'), []);
  assert.deepEqual(names('  '), []);
  assert.equal(C.searchTeachers(null, 'иван').items.length, 0);
});

test('search limit', () => {
  const many = [{ group: 'Г-1', lessons: Array.from({ length: 40 }, (_, k) => lesson({ teacherFull: `Петров Номер${k}`, teacher: `Петров Н${k}` })) }];
  const res = C.searchTeachers(C.prepareIndex(C.buildIndex(many)), 'петров');
  assert.equal(res.items.length, 30);
  assert.equal(res.more, true);
});

test('teacher week reuses the group day logic', () => {
  const t = index().teachers.find((x) => x.n === 'Иванов Иван Иванович');
  const lessons = C.teacherLessons(t);
  const day = C.dayLessons(lessons, 1, 0);
  assert.deepEqual(day.map((l) => [l.pair, l.room, l.groups]), [[2, '3104', 'ИВТ-21, ПМ-31'], [2, '4206', 'ИВТ-21']]);
  assert.equal(day[0].teacher, '');
});

test('three consecutive pairs with different groups are not merged', () => {
  const mk = (pair, groups) => ({ day: 1, cycle: 0, pair, from: `0${pair}:00`, to: `0${pair}:50`, name: 'Х', type: 'Лек', room: '1', teacher: '', teacherFull: '', groups });
  assert.equal(C.dayLessons([mk(1, 'А'), mk(2, 'А'), mk(3, 'Б')], 1, 0).length, 3);
  assert.equal(C.dayLessons([mk(1, 'А'), mk(2, 'А'), mk(3, 'А')], 1, 0).length, 1);
});

test('broken index is rejected', () => {
  assert.equal(C.prepareIndex(null), null);
  assert.equal(C.prepareIndex({ v: 2, teachers: [] }), null);
  assert.equal(C.prepareIndex({ v: 1, teachers: 'x' }), null);
});
