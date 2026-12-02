const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../orioks-plus/src/study-core.js');

const km = (id, week, max, ball, extra = {}) => ({ id, name: 'КМ ' + id, bonus: 0, max_ball: max, week, type: { name: 'Контрольная работа', sh: 'КР' }, balls: ball === undefined ? [] : [{ ball }], irs: [], ...extra });
const dis = (id, name, kms) => ({ id, name, formControl: { name: 'Экзамен' }, segments: [{ allKms: kms }] });
const json = {
  id_semester: 4, sems: [{ id: 4, name: '2026 - 2027 год, 1 семестр', date_start: '31-08-2026' }],
  dises: [
    dis(1, 'Базы данных', [km(11, 2, 10, 8), km(12, 5, 10, 0), km(13, 8, 15), km(14, 8, 5, 5)]),
    dis(2, 'Нейронные сети', [km(21, 5, 20, 17), km(22, 14, 10)]),
    dis(3, 'Спорт', [km(31, 9, 5)]),
  ],
};
const model = S.parseStudy(json, 8, new Date(2026, 9, 20));

test('week list keeps subject order and schedule order', () => {
  const items = S.weekKms(model.subjects, 8);
  assert.deepEqual(items.map((i) => [i.subject.name, i.km.id]), [['Базы данных', 13], ['Базы данных', 14]]);
  assert.deepEqual(S.weekKms(model.subjects, 5).map((i) => [i.subject.name, i.km.id]), [['Базы данных', 12], ['Нейронные сети', 21]]);
  assert.deepEqual(S.weekKms(model.subjects, 3), []);
  assert.deepEqual(S.weekKms([], 1), []);
  assert.deepEqual(S.weekKms(null, 1), []);
});

test('week summary counts graded events and subjects', () => {
  assert.deepEqual(S.weekSummary(S.weekKms(model.subjects, 5)), { count: 2, graded: 2, subjects: 2 });
  assert.deepEqual(S.weekSummary(S.weekKms(model.subjects, 8)), { count: 2, graded: 1, subjects: 1 });
  assert.deepEqual(S.weekSummary([]), { count: 0, graded: 0, subjects: 0 });
});

test('graded means a mark is set, including zero and absence', () => {
  const state = (week, ball) => S.parseStudy({ ...json, dises: [dis(9, 'X', [km(1, week, 10, ball)])] }, 8, new Date(2026, 9, 20)).subjects[0].kms[0];
  assert.equal(S.isGraded(state(2, 7)), true);
  assert.equal(S.isGraded(state(2, 0)), true);
  assert.equal(S.isGraded(state(2, -1)), true);
  assert.equal(S.isGraded(state(2, undefined)), false, 'прошла неделя, балла нет');
  assert.equal(S.isGraded(state(12, undefined)), false, 'впереди');
});

test('the what-if projection is gone', () => {
  assert.equal(S.project, undefined);
});
