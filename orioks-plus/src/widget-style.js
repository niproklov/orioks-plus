// Стили окна живут в Shadow DOM и не пересекаются со стилями сайта.
globalThis.OrioksPlusWidgetCss = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --bg: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476);
  --accent: var(--op-accent, #0b6e99); --accent-text: var(--op-accent-text, #fff); --accent-soft: var(--op-accent-soft, #def0fa);
  --gap: 32px;
  position: fixed; right: var(--gap); bottom: 28px; z-index: 2147483000; color-scheme: var(--op-scheme, light);
  display: flex; flex-direction: column; align-items: flex-end; gap: 10px;
  font: 14px/1.4 "Segoe UI", Roboto, Arial, sans-serif; color: var(--text);
}
[hidden] { display: none !important; }
button, select { font: inherit; color: inherit; }
button { cursor: pointer; }
button:focus-visible, select:focus-visible, a:focus-visible, summary:focus-visible { outline: 3px solid #f0a020; outline-offset: 2px; }

.fab {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 48px; height: 48px; border: 0; border-radius: 50%; padding: 0;
  background: var(--accent); color: var(--accent-text);
  box-shadow: 0 4px 14px rgba(0,0,0,.3);
}
.fab svg { display: block; }
/* В новом виде «Обучения» и «Личных файлов» кнопка помещается в боковое поле и не закрывает страницу */
@media (min-width: 1100px) {
  .root.edge { right: 20px; }
  .root.edge .fab { width: 44px; height: 44px; }
}
/* Поле по бокам контейнера сужается вместе с окном */
@media (min-width: 1200px) { .root.edge { right: clamp(8px, calc((100vw - 1170px) / 2 - 36px), 24px); } }
@media (max-width: 500px) { .root { --gap: 18px; } }

.panel {
  width: min(370px, calc(100vw - var(--gap) - 12px)); height: min(540px, calc(100vh - 106px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--bg); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 12px 40px rgba(0,0,0,.35);
}
header { display: flex; align-items: center; gap: 4px; padding: 10px 8px 10px 14px; background: var(--accent); color: var(--accent-text); }
.title { flex: 1; min-width: 0; }
.title b { display: block; font-size: 15px; }
.title span { display: block; font-size: 12px; opacity: .9; }
.icon { width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--accent-text); font-size: 17px; }
.icon svg { display: block; margin: auto; }
.icon:hover, .icon[aria-pressed=true] { background: rgba(255,255,255,.18); }
.icon[aria-pressed=true] { background: rgba(255,255,255,.3); }

.tabs, .cycles { display: flex; gap: 4px; padding: 8px 10px 0; }
.tabs button, .cycles button { flex: 1; border: 0; border-radius: 8px; padding: 6px 2px; background: var(--soft); }
.tabs button[aria-pressed=true], .cycles button[aria-pressed=true] { background: var(--accent); color: var(--accent-text); }
.cycles button { font-size: 12px; }
.cycles button.current::after { content: " •"; }

main { flex: 1; overflow-y: auto; padding: 4px 10px 10px; overscroll-behavior: contain; }
h3 { margin: 12px 2px 6px; font-size: 13px; font-weight: 700; color: var(--muted); }
h3::first-letter { text-transform: uppercase; }
.card { display: grid; grid-template-columns: 48px 1fr; gap: 10px; padding: 9px 10px; margin-bottom: 6px; border-radius: 10px; background: var(--soft); border-left: 3px solid transparent; }
.card.paired { grid-template-columns: 28px 48px 1fr; }
.pair { align-self: start; padding: 1px 0; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--accent); font-size: 12px; font-weight: 700; line-height: 18px; text-align: center; white-space: nowrap; }
.card.now, .card.next { background: var(--accent-soft); border-left-color: var(--accent); }
.card.past { opacity: .6; }
.time b, .time span { display: block; font-variant-numeric: tabular-nums; }
.time span { font-size: 12px; color: var(--muted); }
.name { font-weight: 600; overflow-wrap: anywhere; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; font-size: 12px; color: var(--muted); }
.chip { padding: 1px 7px; border-radius: 6px; font-weight: 700; color: #111; background: #b9c4d0; }
.chip.lec { background: #f5b942; }
.chip.pr { background: #7ccbea; }
.chip.lab { background: #9fdc8a; }
.badge { margin-top: 4px; font-size: 12px; font-weight: 700; }
.note { margin: 10px 2px; color: var(--muted); }
.note.warn { color: inherit; background: rgba(240,160,32,.18); border-radius: 8px; padding: 8px 10px; }
summary { cursor: pointer; margin: 8px 2px; color: var(--muted); }
.back { margin: 8px 10px 0; padding: 4px 0; border: 0; background: none; color: var(--accent); font-weight: 600; text-align: left; }
.query { display: block; width: 100%; margin: 8px 0 4px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); color: inherit; font: inherit; }
.query:focus-visible { outline: 3px solid #f0a020; outline-offset: 1px; }
progress { display: block; width: 100%; height: 8px; margin: 0 0 8px; accent-color: var(--accent); }
.status { white-space: pre-line; }
.action:disabled { opacity: .6; cursor: default; }
.settings .action { display: block; margin-top: 8px; }
.note.small { margin: 6px 2px; font-size: 12px; }
.results { display: flex; flex-direction: column; gap: 4px; }
.result { padding: 9px 10px; border: 0; border-radius: 8px; background: var(--soft); text-align: left; font-weight: 600; }
.result:hover { background: var(--accent-soft); }
.settings label { display: block; margin: 12px 2px 6px; font-weight: 600; }
.settings select { width: 100%; padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); }
.action { margin-top: 8px; border: 0; border-radius: 8px; padding: 8px 14px; background: var(--accent); color: var(--accent-text); }
footer { display: flex; justify-content: space-between; gap: 8px; padding: 7px 14px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }
footer a { color: inherit; }
@media (prefers-reduced-motion: no-preference) {
  .anim .panel { animation: appear .22s ease-out; }
  .anim button { transition: background-color .18s, filter .18s, transform .18s; }
  .anim .fab:hover { transform: translateY(-2px); }
}
@keyframes appear { from { opacity: 0; translate: 0 10px; } to { opacity: 1; translate: 0 0; } }
`;
