const assert=require('node:assert/strict');const test=require('node:test');
const F=require('../orioks-plus/src/files-core.js');
const sems=['02-09-2024','03-02-2025','01-09-2025','05-02-2026','31-08-2026','',null].map((start,i)=>({id:30+i,start}));
const starts=F.semesterStarts(sems);
test('dates in ORIOKS format, all months',()=>{const w=['янв.','февр.','мар.','апр.','мая','июн.','июл.','авг.','сент.','окт.','нояб.','дек.'];
 w.forEach((m,i)=>{const d=F.parseDate(`5 ${m} 2026 г., 17:46:56`);assert.deepEqual([d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()],[2026,i,5,17,46,56],m);});
 assert.equal(F.parseDate('28.11.2026 10:28').getMonth(),10);assert.equal(F.parseDate('вчера'),null);assert.equal(F.parseDate('31 февр. 2026 г.'),null);});
test('types',()=>{const t=n=>F.fileType(n).category;assert.deepEqual(['a.PNG','b.mp4','c.7z','d.ipynb','e.cpp','f.sql','g.ms12','h.docx','i.pptx','j.xlsx','k.pdf','н.txt','m.rar','q.tar.gz','noext','x.qqq','a. b'].map(t),
 ['image','video','archive','notebook','code','database','circuit','doc','slides','sheet','pdf','text','archive','archive','other','other','other']);
 assert.equal(F.fileType('Lab6 Variant3 N12 (1).sql').ext,'sql');assert.ok(Object.keys(F.TYPES).length>=20);});
test('course, semester and week',()=>{const p=(y,m,d)=>{const r=F.studyPosition(new Date(y,m-1,d,23,59),starts);return [r.course,r.half,r.week]};
 assert.deepEqual(p(2026,11,28),[3,1,13]);assert.deepEqual(p(2026,8,31),[3,1,1]);assert.deepEqual(p(2026,9,7),[3,1,2]);assert.deepEqual(p(2024,9,11),[1,1,2]);assert.deepEqual(p(2025,2,3),[1,2,1]);assert.deepEqual(p(2026,2,2),[2,2,1]);assert.deepEqual(p(2025,12,20),[2,1,16]);assert.deepEqual(p(2026,8,20),[2,2,null]);assert.deepEqual(p(2024,7,1),[null,null,null]);assert.equal(F.studyPosition(new Date(),[]),null);});
test('groups',()=>{const files=['28 нояб. 2026 г., 10:00:00','2 нояб. 2026 г., 10:00:00','30 окт. 2026 г., 10:00:00','20 июн. 2026 г., 09:00:00','?'].map((s,i)=>({name:'f'+i,date:F.parseDate(s)}));
 const m=F.byMonths(files);assert.deepEqual(m.map(g=>[g.title,g.files.length]),[['Ноябрь 2026',2],['Октябрь 2026',1],['Июнь 2026',1],['Дата неизвестна',1]]);
 const w=F.byWeeks(files,starts);assert.deepEqual(w.map(s=>s.title),['3 курс · 1 семестр','2 курс · 2 семестр','Дата неизвестна']);assert.deepEqual(w[0].weeks.map(x=>x.title),['Неделя 13 · 23–29 ноября','Неделя 10 · 2–8 ноября','Неделя 9 · 26 октября – 1 ноября']);assert.deepEqual(w[1].weeks.map(x=>x.title),['Неделя 20 · 15–21 июня']);});
test('links and counts',()=>{assert.equal(F.safeLink('javascript:alert(1)','https://orioks.miet.ru/'),'');assert.equal(F.safeLink(null,'https://orioks.miet.ru/'),'');assert.equal(F.safeLink('/storage/d/1/a/Отчёт (1).pdf','https://orioks.miet.ru/personal/files/index'),'https://orioks.miet.ru/storage/d/1/a/%D0%9E%D1%82%D1%87%D1%91%D1%82%20(1).pdf');
 assert.deepEqual([1,2,5,11,21,101].map(F.countTitle),['1 файл','2 файла','5 файлов','11 файлов','21 файл','101 файл']);});
test('search by file name',()=>{
 const f=['Lab6 Variant3 N12 (1).sql','Отчёт по ЛР5.docx','scheme.ms12','notes.txt'].map(name=>({name}));
 const names=q=>F.search(f,q).map(x=>x.name);
 assert.deepEqual(names(''),f.map(x=>x.name));assert.deepEqual(names('   '),f.map(x=>x.name));
 assert.deepEqual(names('variant n12'),['Lab6 Variant3 N12 (1).sql']);
 assert.deepEqual(names('SQL'),['Lab6 Variant3 N12 (1).sql']);assert.deepEqual(names('.docx'),['Отчёт по ЛР5.docx']);
 assert.deepEqual(names('отчет'),['Отчёт по ЛР5.docx'],'ё и е не различаются');assert.deepEqual(names('отчёт лр5'),['Отчёт по ЛР5.docx']);
 assert.deepEqual(names('ms12 lab'),[]);assert.deepEqual(names('nothing'),[]);
});
test('search highlight keeps the name intact',()=>{
 const join=p=>p.map(x=>x.text).join('');
 const a=F.highlight('Lab6 Variant3 N12 (1).sql','var n1');assert.equal(join(a),'Lab6 Variant3 N12 (1).sql');
 assert.deepEqual(a.filter(x=>x.hit).map(x=>x.text),['Var','N1']);
 assert.deepEqual(F.highlight('Отчёт.docx','ОТЧЕТ'),[{text:'Отчёт',hit:true},{text:'.docx',hit:false}]);
 assert.deepEqual(F.highlight('aaa','aa'),[{text:'aaa',hit:true}]);
 assert.deepEqual(F.highlight('abc',''),[{text:'abc',hit:false}]);assert.deepEqual(F.highlight('abc','x'),[{text:'abc',hit:false}]);
});
