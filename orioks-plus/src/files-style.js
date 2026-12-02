globalThis.OrioksPlusFilesCss = `
:host { display: block; }
.root {
  --bg: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476); --link: var(--op-link, #0a6893);
  font: 14px/1.3 "Segoe UI", Roboto, Arial, sans-serif; color: var(--text); color-scheme: var(--op-scheme, light); text-align: left;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, select { font: inherit; color: inherit; cursor: pointer; }
a { color: var(--link); text-decoration: none; }
a:hover { text-decoration: underline; }
:focus-visible { outline: 3px solid #f0a020; outline-offset: 1px; }
h2 { margin: 0; font-size: 20px; }
.muted { color: var(--muted); }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 10px; }
.seg { display: inline-flex; gap: 3px; padding: 3px; border-radius: 10px; background: var(--soft); }
.seg button { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; }
.seg button[aria-pressed=true] { background: var(--op-pick, #8ed0f0); color: var(--op-pick-text, #12202b); }
label.group { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted); }
select { height: 34px; border: 1px solid var(--line); border-radius: 9px; background: var(--bg); color: var(--text); padding: 0 8px; font-size: 13px; }
.find { margin-bottom: 10px; }
.search { display: flex; align-items: center; gap: 10px; height: 40px; max-width: 520px; padding: 0 6px 0 12px; border: 1px solid var(--op-border-strong, #bcc9d6); border-radius: 10px; background: var(--op-input, #fff); cursor: text; }
.search:focus-within { border-color: var(--op-accent, #0b6e99); box-shadow: 0 0 0 1px var(--op-accent, #0b6e99); }
.search svg { flex: none; color: var(--muted); }
.search input { flex: 1; min-width: 0; height: 34px; border: 0; outline: 0; background: transparent; font-size: 14px; -webkit-appearance: none; appearance: none; }
.search input::-webkit-search-cancel-button { display: none; }
.search input::placeholder { color: var(--muted); opacity: 1; }
.search .clear { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); }
.search .clear:hover { background: var(--soft); }
mark { padding: 0 1px; border-radius: 3px; background: var(--op-accent-soft, #def0fa); color: inherit; box-shadow: inset 0 -2px 0 var(--op-accent, #0b6e99); }
.empty p { margin: 0 0 10px; }
.content { margin-bottom: 90px; }
.notice { padding: 9px 12px; margin-bottom: 10px; border: 1px solid var(--op-warn-line, #eed493); border-radius: 10px; background: var(--op-warn-bg, #fcf0cf); color: var(--op-warn-text, #6d4a00); }
.empty { padding: 30px; border: 1px dashed var(--line); border-radius: 12px; text-align: center; color: var(--muted); }

h3 { display: flex; align-items: baseline; gap: 10px; margin: 18px 0 8px; font-size: 16px; }
section:first-child > h3 { margin-top: 4px; }
h4 { margin: 10px 2px 5px; font-size: 13px; font-weight: 600; color: var(--muted); }
h3 small, h4 small { font-size: 12px; font-weight: 400; color: var(--muted); }

ul { margin: 0; padding: 0; list-style: none; }
.list { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.list li { display: grid; grid-template-columns: 30px minmax(0,1fr) auto auto; align-items: center; gap: 12px; padding: 5px 10px 5px 12px; min-height: 48px; }
.list li + li { border-top: 1px solid var(--line); }
.list li:hover { background: var(--op-hover, #eaf2f8); }
.list .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.list time { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.actions { display: flex; gap: 6px; }
.act { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); font-size: 13px; }
.act:hover { filter: brightness(.95); }
a.act { color: var(--text); }
a.act:hover { text-decoration: none; }
.act.delete { background: transparent; color: var(--op-danger, #c0392b); }
.act.delete:hover { background: var(--op-bad-bg, #fbe3e0); color: var(--op-bad-text, #8a251a); }
@media (max-width: 640px) {
  .search { height: 48px; max-width: none; }
  .search .clear { width: 44px; height: 44px; }
  .list li { grid-template-columns: 30px minmax(0,1fr) auto; row-gap: 0; }
  .list .file-icon { grid-row: span 2; }
  .list time { grid-column: 2; grid-row: 2; }
  .list .actions { grid-column: 3; grid-row: 1 / span 2; }
  .act span { display: none; }
}
/* Совсем узкое окно: кнопки уходят под имя и дату и не наезжают на них. */
@media (max-width: 480px) {
  .list li { grid-template-columns: 30px minmax(0,1fr); padding-top: 8px; padding-bottom: 8px; }
  .list .file-icon { grid-row: span 3; }
  .list .actions { grid-column: 2; grid-row: 3; margin-top: 6px; }
  .list .act { width: 44px; height: 32px; justify-content: center; padding: 0; }
}

.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr)); gap: 10px; }
.tiles li { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 10px 10px; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; text-align: center; min-width: 0; }
.tiles li:hover { border-color: var(--op-accent, #0b6e99); }
.tiles .name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; width: 100%; min-height: 34px; font-size: 13px; overflow-wrap: anywhere; }
.tiles time { font-size: 12px; color: var(--muted); }
.tiles .act span { display: none; }
.tiles .act { width: 38px; justify-content: center; padding: 0; }

dialog { width: min(440px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; padding: 16px 18px; border: 1px solid var(--line); border-radius: 16px; background: var(--bg); color: var(--text); }
dialog::backdrop { background: rgba(10, 15, 20, .55); }
.dialog-head { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
.dialog-head b { flex: 1; min-width: 0; overflow-wrap: anywhere; font-size: 16px; }
.close { display: inline-flex; padding: 4px; border: 0; border-radius: 8px; background: transparent; }
.qr { display: flex; justify-content: center; margin-bottom: 12px; }
.qr svg { width: min(260px, 100%); height: auto; border-radius: 12px; border: 1px solid var(--line); }
.qr-bg { fill: var(--op-qr-bg, #fff); }
.qr-fg { fill: var(--op-qr-fg, #0a4a68); }
code { display: block; padding: 10px 12px; margin-bottom: 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--op-input, #fff); font: 12.5px/1.5 ui-monospace, "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace; word-break: break-all; -webkit-user-select: all; user-select: all; cursor: text; }
.dialog-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.dialog-foot span { flex: 1; font-size: 13px; color: var(--muted); }
.dialog-foot .act { height: 34px; padding: 0 14px; }
.dialog-foot .primary { background: var(--op-accent, #0b6e99); border-color: var(--op-accent, #0b6e99); color: var(--op-accent-text, #fff); }

@media (prefers-reduced-motion: no-preference) {
  .anim button, .anim a, .anim li { transition: background-color .18s, border-color .18s, filter .18s, translate .18s; }
  .anim .tiles li:hover { translate: 0 -3px; }
  .anim .content.swap { animation: appear .24s ease-out; }
  .anim dialog[open] { animation: appear .2s ease-out; }
}
@keyframes appear { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }
`;
