globalThis.OrioksPlusResourcesCss = `
:host { all: initial; }
dialog {
  --bg: var(--op-bg, #f4f6f9); --surface: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476); --link: var(--op-link, #0a6893);
  position: fixed; inset: 0; width: 100vw; height: 100vh; height: 100dvh; max-width: 100vw; max-height: 100vh; max-height: 100dvh;
  margin: 0; padding: 0; border: 0; background: var(--bg); color: var(--text); color-scheme: var(--op-scheme, light);
  font: 14px/1.35 "Segoe UI", Roboto, Arial, sans-serif; text-align: left; overflow: hidden;
}
dialog[open] { display: flex; flex-direction: column; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
a { color: var(--link); text-decoration: none; }
a:hover { text-decoration: underline; }
:focus-visible { outline: 3px solid #f0a020; outline-offset: 1px; }

header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 12px 20px; background: var(--surface); border-bottom: 1px solid var(--line); }
.title { flex: 1; min-width: 180px; }
.title small { display: block; font-size: 12px; color: var(--muted); }
h2 { margin: 0; font-size: 20px; line-height: 1.25; }
.search { display: flex; align-items: center; gap: 8px; flex: 0 1 360px; height: 38px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--op-input, #fff); color: var(--muted); }
.search:focus-within { outline: 3px solid #f0a020; outline-offset: 1px; }
.search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text); }
.close { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--soft); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 20px; background: var(--surface); border-bottom: 1px solid var(--line); }
.chip { display: inline-flex; align-items: center; gap: 7px; min-height: 30px; padding: 0 12px; border: 1px solid var(--line); border-radius: 15px; background: transparent; font-size: 13px; }
.chip small { color: var(--muted); }
.chip[aria-pressed=true] { background: var(--op-pick, #8ed0f0); border-color: var(--op-pick, #8ed0f0); color: var(--op-pick-text, #12202b); font-weight: 600; }
.chip[aria-pressed=true] small { color: inherit; }

.body { flex: 1; display: flex; min-height: 0; }
nav { flex: 0 0 270px; overflow: auto; padding: 14px 10px 20px 20px; border-right: 1px solid var(--line); }
nav button { display: flex; align-items: baseline; gap: 8px; width: 100%; padding: 8px 10px; border: 0; border-radius: 9px; background: transparent; text-align: left; font-size: 13px; line-height: 1.3; }
nav button:hover { background: var(--op-hover, #eaf2f8); }
nav button span { flex: 1; }
nav button small { color: var(--muted); }
main { flex: 1; min-width: 0; overflow: auto; padding: 4px 20px 30px; scroll-behavior: auto; }
section { scroll-margin-top: 4px; }
h3 { display: flex; align-items: baseline; gap: 10px; margin: 18px 0 10px; font-size: 16px; }
h3 small { font-size: 12px; font-weight: 400; color: var(--muted); white-space: nowrap; }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(330px, 100%), 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 40px minmax(0,1fr); grid-template-rows: 1fr auto; gap: 8px 12px; padding: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; }
li:hover { border-color: var(--op-accent, #0b6e99); }
li.hidden-item { border-style: dashed; }
li.hidden-item .file-icon { opacity: .55; }
.about { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.name { font-weight: 600; overflow-wrap: anywhere; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; }
.tag { padding: 2px 8px; border-radius: 6px; background: var(--soft); font-size: 12px; }
.tag.lecture { background: #bfe8c6; color: #12202b; }
.tag.online { background: #f9c9c4; color: #12202b; }
.tag.tasks { background: #bcdcfa; color: #12202b; }
.tag.control { background: #fbe29a; color: #12202b; }
.meta { font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
.note { display: flex; align-items: flex-start; gap: 5px; font-size: 12px; overflow-wrap: anywhere; }
.flame { display: inline-flex; flex: none; color: #e0561b; }
.actions { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.act { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); color: var(--text); font-size: 13px; }
a.act:hover { text-decoration: none; filter: brightness(.95); }
.state { margin: 60px auto; max-width: 460px; text-align: center; color: var(--muted); }
.state .actions { justify-content: center; margin-top: 12px; }
.spinner { width: 34px; height: 34px; margin: 0 auto 12px; border: 3px solid var(--line); border-top-color: var(--op-accent, #0b6e99); border-radius: 50%; }

@media (max-width: 860px) {
  nav { display: none; }
  header { padding: 10px 12px; }
  .search { order: 3; flex: 1 1 100%; }
  .chips { flex-wrap: nowrap; overflow-x: auto; padding: 8px 12px; }
  .chip { flex: none; }
  main { padding: 0 12px 24px; }
}
@media (max-width: 420px) { .close span { display: none; } }
@media (prefers-reduced-motion: no-preference) {
  dialog.anim[open] { animation: appear .22s ease-out; }
  .anim main > section { animation: appear .24s ease-out; }
  .anim li, .anim button, .anim .act { transition: background-color .18s, border-color .18s, filter .18s; }
  .anim main { scroll-behavior: smooth; }
  .spinner { animation: spin .9s linear infinite; }
}
@keyframes appear { from { opacity: 0; translate: 0 10px; } to { opacity: 1; translate: 0 0; } }
@keyframes spin { to { rotate: 360deg; } }
`;
