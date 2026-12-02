globalThis.OrioksPlusStudyCss = `
:host { display: block; }
.root {
  --bg: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476); --link: var(--op-link, #0a6893);
  --sel: var(--op-selected, #dcedf9); --now: var(--op-now, rgba(0,125,190,.13)); --nowhead: var(--op-nowhead, #1b6f9c); --dash: var(--op-dash, #8495ab); --chip: var(--op-chip, #e6edf4);
  --pick: var(--op-pick, #8ed0f0); --pick-text: var(--op-pick-text, #12202b);
  --g1: #f4877f; --g2: #f8a968; --g3: #f3d25a; --g4: #b2d862; --g5: #6ccd72; --g6: linear-gradient(135deg, #3f97fb 0%, #86c1fc 55%, #c4e2ff 100%); --ink: #12202b;
  font: 14px/1.25 "Segoe UI", Roboto, Arial, sans-serif; color: var(--text); color-scheme: var(--op-scheme, light); text-align: left; margin-bottom: 84px;
  display: flex; flex-direction: column; gap: 10px;
}
.root > div:empty { display: none; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input, select { font: inherit; color: inherit; }
button, select { cursor: pointer; }
a { color: var(--link); }
:focus-visible { outline: 3px solid #f0a020; outline-offset: -2px; }
h2 { margin: 0; font-size: 20px; }
h3 { margin: 0; font-size: 16px; }
.muted { color: var(--muted); }

.top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.top .grow { flex: 1; }
.top select, .chip-btn { height: 32px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); padding: 0 11px; font-size: 13px; }
.chip-btn[aria-expanded=true] { background: var(--sel); }
.seg { display: inline-flex; gap: 3px; padding: 3px; border-radius: 10px; background: var(--soft); }
.seg button { min-height: 28px; padding: 0 14px; border: 0; border-radius: 8px; background: transparent; }
.seg button[aria-pressed=true] { background: var(--pick); color: var(--pick-text); }
.pop, .notice { padding: 10px 14px; background: var(--soft); border: 1px solid var(--line); border-radius: 10px; display: flex; flex-wrap: wrap; gap: 6px 24px; }
.pop.column { flex-direction: column; gap: 5px; }
.notice { border-color: #d69a00; }
.small-btn { border: 1px solid var(--line); border-radius: 7px; background: var(--chip); padding: 4px 11px; text-decoration: none; display: inline-block; }

.table { overflow-x: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; }
.table > div { min-width: 860px; }
.tr { display: grid; width: 100%; }
button.tr { align-items: stretch; min-height: 38px; padding: 0; border: 0; border-top: 1px solid var(--line); background: transparent; text-align: left; }
button.tr[aria-pressed=true] { background: var(--sel); }
.th { font-size: 12px; color: var(--muted); text-align: center; }
.th span { padding: 6px 0; }
.th button { display: block; width: 100%; min-height: 30px; padding: 6px 0; border: 0; background: transparent; color: inherit; font-size: 12px; }
.th button:hover { background: var(--op-hover, #eaf2f8); }
.th button.now:hover { background: var(--nowhead); filter: brightness(1.15); }
.th button[aria-pressed=true] { background: var(--pick); color: var(--pick-text); font-weight: 700; box-shadow: inset 0 -3px 0 var(--nowhead); }
.th span:first-child { padding-left: 14px; text-align: left; }
.th .now { background: var(--nowhead); color: #fff; font-weight: 700; }
.subject { align-self: center; display: flex; align-items: center; gap: 7px; padding: 2px 8px 2px 10px; font-size: 13px; line-height: 1.2; min-width: 0; }
.dot { width: 8px; height: 8px; flex: none; border-radius: 50%; }
.dot.on { background: #ff5d52; }
.total { align-self: center; display: flex; align-items: center; justify-content: center; gap: 4px; }
.total b { min-width: 40px; padding: 4px 3px; border-radius: 7px; background: var(--chip); text-align: center; font-size: 16px; }
.total small { width: 26px; font-size: 11px; color: var(--muted); }
.cell { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 2px; padding: 2px 1px; min-width: 0; }
.cell.now { background: var(--now); }
.cell.sel { background: var(--sel); }
.km { width: 100%; max-width: 34px; height: 26px; border: 1px solid transparent; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: var(--ink); }
.cell.two .km { height: 17px; }
.cell.many .km { height: 13px; font-size: 10px; }
.g1 { background: var(--g1) !important; color: var(--ink); } .g2 { background: var(--g2) !important; color: var(--ink); } .g3 { background: var(--g3) !important; color: var(--ink); }
.g4 { background: var(--g4) !important; color: var(--ink); } .g5 { background: var(--g5) !important; color: var(--ink); }
.g6 { background: var(--g6) !important; color: var(--ink); }
.km.open { border: 1px dashed var(--dash); color: var(--muted); font-weight: 400; }
.km.late { border: 2px dashed #e09a10; color: var(--muted); }

.panel { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px 12px; display: flex; flex-direction: column; gap: 8px; scroll-margin: 8px; }
.panel-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.pill { padding: 3px 10px; border-radius: 20px; background: var(--chip); font-size: 13px; }
.body { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px 18px; }
.main { flex: 999 1 540px; min-width: 0; display: flex; flex-direction: column; gap: 7px; }
.kms { display: grid; grid-template-columns: minmax(0,1fr); column-gap: 20px; }
@media (min-width: 900px) { .kms { grid-auto-flow: column; grid-template-columns: repeat(2, minmax(0,1fr)); grid-template-rows: repeat(var(--rows), minmax(32px, auto)); } }
.line { display: grid; grid-template-columns: 48px minmax(0,1fr) 72px; align-items: center; column-gap: 8px; min-height: 32px; border-top: 1px solid var(--line); }
.line.picked { background: var(--sel); }
.line > .week { font-size: 12px; color: var(--muted); }
.line > .week.now { color: var(--link); font-weight: 700; }
.line > button { min-width: 0; padding: 0; border: 0; background: transparent; text-align: left; }
.line > button span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; line-height: 16px; }
.line > button span + span { font-size: 11px; line-height: 14px; color: var(--muted); }
.line > .value { display: flex; justify-content: flex-end; }
.score { min-width: 66px; padding: 4px 3px; border-radius: 7px; text-align: center; font-size: 13px; font-weight: 700; }
.pend { min-width: 66px; padding: 3px 3px; border: 1px dashed var(--dash); border-radius: 7px; text-align: center; font-size: 13px; color: var(--muted); }
.pend.late { border: 2px dashed #e09a10; padding: 2px 3px; }
.line.wk { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.4fr) 72px; column-gap: 14px; }
.line.wk > .to-subject span { font-weight: 600; }
.line.wk > .to-subject:hover span { color: var(--link); text-decoration: underline; }
.panel-head .small-btn { margin-left: auto; }
.under { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 16px; font-size: 13px; }
.actions { display: flex; flex-wrap: wrap; gap: 4px 12px; }

.info { flex: 1 1 340px; max-width: 360px; display: flex; flex-direction: column; gap: 7px; padding: 8px 12px; background: var(--soft); border-radius: 10px; font-size: 13px; overflow-wrap: anywhere; }
@media (max-width: 899px) { .info { max-width: none; } }
.label { font-size: 11px; color: var(--muted); margin-bottom: 2px; }
.info p { margin: 0; }
.info p + p { margin-top: 3px; }
.teacher a { font-size: 12px; }
.facts { display: grid; grid-template-columns: 70px minmax(0,1fr); column-gap: 8px; row-gap: 3px; }
.facts { align-items: baseline; }
.facts .label { margin: 0; }
/* Узкое окно: названия предметов остаются на месте, недели прокручиваются */
@media (max-width: 640px) {
  .line.wk { grid-template-columns: minmax(0, 1fr) 72px; grid-template-areas: "s v" "k v"; row-gap: 0; padding: 4px 0; }
  .line.wk > .to-subject { grid-area: s; }
  .line.wk > button:nth-child(2) { grid-area: k; }
  .line.wk > .value { grid-area: v; }
  .th button { min-height: 38px; }
}
@media (max-width: 900px) {
  .table { --name-width: 140px; }
  .th span:first-child, .subject { position: sticky; left: 0; z-index: 1; align-self: stretch; background: var(--bg); }
  button.tr[aria-pressed=true] .subject { background: var(--sel); }
}
.links { display: flex; flex-wrap: wrap; gap: 6px; }
.small-btn.main-link { background: var(--pick); border-color: var(--pick); color: var(--pick-text); font-weight: 700; }
.news { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 3px; }
.kaf { border-top: 1px solid var(--line); padding-top: 5px; font-size: 12px; color: var(--muted); }
/* Анимации включаются классом .anim по настройке */
@media (prefers-reduced-motion: no-preference) {
  .anim button, .anim a, .anim .km { transition: background-color .18s, color .18s, border-color .18s, filter .18s, transform .18s; }
  .anim button.tr:hover .total b { transform: scale(1.08); }
  .anim .pop, .anim .notice { animation: appear .2s ease-out; }
  .anim .panel.swap > * { animation: appear .24s ease-out; }
}
button.tr:not([aria-pressed=true]):hover { background: var(--op-hover, #eaf2f8); }
@keyframes appear { from { opacity: 0; translate: 0 4px; } to { opacity: 1; translate: 0 0; } }
`;
