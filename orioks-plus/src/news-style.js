globalThis.OrioksPlusNewsCss = `
:host { display: block; }
.root {
  --bg: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --strong: var(--op-border-strong, #bcc9d6);
  --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476); --link: var(--op-link, #0a6893); --accent: var(--op-accent, #0b6e99); --accent-text: var(--op-accent-text, #fff);
  display: flex; flex-direction: column; gap: 12px; padding: 20px 24px 14px; margin-bottom: 90px;
  background: var(--bg); border: 1px solid var(--line); border-top: 0; border-radius: 0 0 12px 12px;
  font: 14px/1.3 "Segoe UI", Roboto, Arial, sans-serif; color: var(--text); color-scheme: var(--op-scheme, light); text-align: left;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
a { color: inherit; text-decoration: none; }
:focus-visible { outline: 3px solid #f0a020; outline-offset: 1px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.muted { color: var(--muted); }
svg { flex: none; }

.head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; }
h2 { margin: 0; font-size: 24px; font-weight: 700; }
.head .muted { font-size: 14px; }

.search { display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 8px 0 14px; border: 1px solid var(--strong); border-radius: 10px; background: var(--op-input, #fff); cursor: text; }
.search:focus-within { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.search svg { color: var(--muted); }
.search input { flex: 1; min-width: 0; height: 38px; border: 0; outline: 0; background: transparent; font-size: 15px; -webkit-appearance: none; appearance: none; }
.search input::-webkit-search-cancel-button { display: none; }
.search input::placeholder { color: var(--muted); opacity: 1; }
.search .clear { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); }
.search .clear:hover { background: var(--soft); }

.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.seg { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--strong); border-radius: 10px; background: var(--soft); }
.seg button { min-height: 30px; padding: 0 16px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; }
.seg button[aria-pressed=true] { background: var(--accent); color: var(--accent-text); font-weight: 500; }
.chip { flex: none; height: 34px; padding: 0 14px; border: 1px solid var(--strong); border-radius: 17px; background: var(--bg); font-size: 13px; white-space: nowrap; }
.chip[aria-pressed=true] { border-color: var(--accent); background: var(--accent); color: var(--accent-text); font-weight: 500; }
.chip:hover:not([aria-pressed=true]) { background: var(--op-hover, #eaf2f8); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.jump { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; font-size: 13px; color: var(--muted); }
.jump .chip { height: 30px; padding: 0 12px; font-size: 12px; color: var(--text); }

.notice { margin: 0; padding: 9px 12px; border: 1px solid var(--op-warn-line, #eed493); border-radius: 10px; background: var(--op-warn-bg, #fcf0cf); color: var(--op-warn-text, #6d4a00); }
.found { margin: 0; font-size: 13px; color: var(--muted); }
.empty { padding: 28px; border: 1px dashed var(--line); border-radius: 12px; text-align: center; color: var(--muted); }
.empty button { margin-top: 10px; height: 34px; padding: 0 14px; border: 1px solid var(--strong); border-radius: 9px; background: var(--soft); }

.gh { display: flex; align-items: center; gap: 8px; width: 100%; padding: 0 4px; border: 0; border-bottom: 1px solid var(--line); background: transparent; text-align: left; scroll-margin-top: 70px; }
.gh svg { color: var(--muted); transition: none; }
.gh[aria-expanded=false] svg { transform: rotate(-90deg); }
.gh:hover { background: var(--op-hover, #eaf2f8); }
.gh .name { font-weight: 700; white-space: nowrap; }
.gh .meta { font-size: 13px; color: var(--muted); }
.gh.d0 { height: 44px; font-size: 16px; }
.gh.d1 { height: 38px; padding-left: 20px; font-size: 14.5px; }
.gh.d2 { height: 34px; padding-left: 36px; font-size: 13.5px; }
.gh.d2 .name { font-weight: 500; }
.node + .node > .gh.d0 { margin-top: 0; }

ul { margin: 0; padding: 0; list-style: none; }
.row a { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; align-items: center; gap: 16px; min-height: 40px; padding: 0 12px; border-bottom: 1px solid var(--line); }
.row a:hover { background: var(--op-hover, #eaf2f8); }
.row.unread a { box-shadow: inset 4px 0 0 var(--op-warn, #a86b00); }
.row.unread .title { font-weight: 600; }
.row time { font-size: 13px; color: var(--muted); white-space: nowrap; }
.row .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14.5px; }
.row .tag { padding: 2px 10px; border-radius: 6px; background: var(--soft); font-size: 12px; color: var(--muted); }
.row .when { display: none; }
.d2 + ul .row a, .node > .d2 ~ ul .row a { padding-left: 52px; }
mark { padding: 0 1px; border-radius: 3px; background: var(--op-accent-soft, #def0fa); color: inherit; box-shadow: inset 0 -2px 0 var(--accent); }

/* Вкладки «Новости ВУЗа» и «Сообщения преподавателей» */
.pane { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.pane > * { min-width: 0; }
.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); }
.tab { display: flex; align-items: center; justify-content: center; gap: 8px; height: 48px; margin-bottom: -1px; padding: 0 18px; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--muted); font-size: 15px; }
.tab:hover { background: var(--op-hover, #eaf2f8); }
.tab[aria-selected=true] { border-bottom-color: var(--accent); color: var(--text); font-weight: 600; }
.tab .short { display: none; }
.badge { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: var(--accent); color: var(--accent-text); font-size: 12px; font-weight: 700; }

.trow { border-bottom: 1px solid var(--line); }
.trow.unread { box-shadow: inset 4px 0 0 var(--op-warn, #a86b00); }
.trow.open { background: var(--soft); }
.thead { display: grid; grid-template-columns: 16px 250px minmax(0, 1fr) 150px 92px 40px; align-items: center; gap: 14px; width: 100%; min-height: 44px; padding: 0 12px; border: 0; background: transparent; text-align: left; }
.thead:hover { background: var(--op-hover, #eaf2f8); }
.trow.open .thead:hover { background: transparent; }
.thead > svg { color: var(--muted); }
.trow:not(.open) .thead > svg { transform: rotate(-90deg); }
.m { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--muted); font-size: 13px; }
.m svg { flex: none; }
.m span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m.subj { font-size: 13.5px; }
.ttitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14.5px; }
.trow.unread .ttitle { font-weight: 600; }
.trow.open .ttitle { font-weight: 600; white-space: normal; }
.tbody { max-width: 1280px; padding: 2px 24px 14px 306px; }
.tbody p { margin: 0 0 6px; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
.tbody a.ext { color: var(--link); text-decoration: underline; text-underline-offset: 2px; }
.tfoot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; margin-top: 8px; font-size: 12.5px; }
.tfoot .site { display: flex; align-items: center; gap: 6px; color: var(--link); font-size: 13px; font-weight: 500; }
.notice .inline { padding: 0; border: 0; background: transparent; color: inherit; text-decoration: underline; }
.tcontrols .chips { flex: 1; align-items: center; min-width: 0; }
.refresh { margin-left: auto; color: var(--muted); }
.refresh:disabled { opacity: .6; cursor: default; }
.menuwrap { position: relative; }
.subjectchip { display: inline-flex; align-items: center; gap: 8px; max-width: 320px; }
.subjectchip .lbl { overflow: hidden; text-overflow: ellipsis; }
.scrim { position: fixed; inset: 0; z-index: 4; }
.menu { position: absolute; left: 0; top: calc(100% + 6px); z-index: 5; width: 330px; max-height: 60vh; overflow: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); box-shadow: 0 12px 32px rgba(0, 0, 0, .25); }
.mtitle { display: none; }
.opt { display: flex; align-items: center; gap: 10px; width: 100%; height: 44px; padding: 0 14px; border: 0; background: transparent; text-align: left; font-size: 14px; }
.opt:hover { background: var(--op-hover, #eaf2f8); }
.opt[aria-selected=true] { background: var(--soft); font-weight: 500; }
.opt .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.opt .c { font-size: 12.5px; color: var(--muted); }
.mnote { padding: 10px 14px; border-top: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }

@media (max-width: 640px) {
  .root { padding: 12px 10px 14px; gap: 10px; border-radius: 0; }
  h2 { font-size: 22px; }
  .search { height: 48px; }
  .search .clear { width: 44px; height: 44px; }
  .seg { display: flex; }
  .seg button { flex: 1; min-height: 40px; }
  .controls { flex-direction: column; align-items: stretch; gap: 10px; }
  .chips, .jump { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 -10px; padding: 0 10px; }
  .chips::-webkit-scrollbar, .jump::-webkit-scrollbar { display: none; }
  .chip { height: 44px; padding: 0 16px; font-size: 14px; }
  .jump { margin-left: -10px; align-items: center; }
  .jump { white-space: nowrap; }
  .jump .chip { height: 44px; font-size: 13px; }
  .gh.d0 { height: 48px; }
  .gh.d1 { height: 44px; padding-left: 14px; }
  .gh.d2 { height: 40px; padding-left: 24px; }
  .row a { grid-template-columns: minmax(0, 1fr); gap: 3px; min-height: 72px; padding: 8px 12px; align-content: center; }
  .row .title { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font-size: 15px; line-height: 1.3; order: 1; }
  .row time, .row .tag { display: none; }
  .row .when { display: block; order: 2; font-size: 12.5px; color: var(--muted); }
  .d2 + ul .row a, .node > .d2 ~ ul .row a { padding-left: 36px; }
  .tab { flex: 1; min-width: 0; gap: 6px; padding: 0 6px; font-size: 13.5px; white-space: nowrap; }
  .tab .long { display: none; }
  .tab .short { display: inline; }
  .thead { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 12px; min-height: 72px; padding: 10px 12px; }
  .thead > svg { align-self: flex-start; margin-top: 2px; margin-right: -2px; }
  .ttitle { flex: 1 1 calc(100% - 34px); order: 1; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font-size: 15px; line-height: 1.3; }
  .trow.open .ttitle { display: block; }
  .m.subj { order: 2; flex: 0 0 100%; padding-left: 30px; font-size: 12.5px; }
  .m.who, .m.when, .m.cm { order: 3; font-size: 12.5px; }
  .m.who { margin-left: 30px; }
  .tbody { padding: 0 14px 6px 42px; }
  .tfoot .site { min-height: 44px; font-size: 14px; }
  .refresh { margin-left: 0; }
  .tcontrols .chips { flex: 0 0 auto; max-width: calc(100% + 20px); }
  .scrim { background: rgba(0, 0, 0, .45); z-index: 6; }
  .menu { position: fixed; left: 0; right: 0; bottom: 0; top: auto; z-index: 7; width: auto; max-height: 70vh; padding-bottom: 12px; border-radius: 16px 16px 0 0; }
  .mtitle { display: block; padding: 14px 16px 8px; font-size: 13px; font-weight: 500; color: var(--muted); }
  .opt { height: 52px; padding: 0 16px; font-size: 15px; }
  .mnote { padding: 12px 16px; font-size: 13px; }
}
@media (prefers-reduced-motion: no-preference) {
  .anim .row a, .anim .gh, .anim .chip, .anim .seg button, .anim .tab, .anim .thead { transition: background-color .15s, border-color .15s; }
  .anim .list.swap { animation: appear .2s ease-out; }
}
@keyframes appear { from { opacity: 0; translate: 0 5px; } to { opacity: 1; translate: 0 0; } }
`;
