globalThis.OrioksPlusMietCss = `
:host { all: initial; }
.page {
  --page: var(--op-bg, #f4f6f9); --bg: var(--op-surface, #fff); --soft: var(--op-raised, #eef2f6); --line: var(--op-border, #dbe3ec); --text: var(--op-text, #1d2733); --muted: var(--op-muted, #556476);
  --accent: var(--op-accent, #0b6e99); --accent-text: var(--op-accent-text, #fff); --accent-soft: var(--op-accent-soft, #def0fa);
  position: fixed; inset: 0; z-index: 2147483000; overflow-y: auto; background: var(--page); color: var(--text); color-scheme: var(--op-scheme, light);
  font: 15px/1.45 "Segoe UI", Roboto, Arial, sans-serif; text-align: left;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #f0a020; outline-offset: 2px; }
.wrap { max-width: 1160px; margin: 0 auto; padding: 16px 16px 40px; }
header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
h1 { margin: 0; font-size: 24px; }
h2 { margin: 0 0 10px; font-size: 17px; }
h2::first-letter, h3::first-letter { text-transform: uppercase; }
h3 { margin: 0 0 8px; font-size: 14px; }
p { margin: 4px 0; }
.grow { flex: 1; }
.muted { color: var(--muted); }
.small { font-size: 13px; }
input[type=search] { width: 170px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); }
.btn { border: 1px solid var(--line); border-radius: 10px; padding: 8px 13px; background: var(--bg); }
.btn:disabled { opacity: .5; cursor: default; }
.seg { display: inline-flex; gap: 3px; padding: 3px; border-radius: 12px; background: var(--bg); border: 1px solid var(--line); }
.seg button { border: 0; border-radius: 9px; padding: 6px 14px; background: transparent; }
.seg button[aria-pressed=true] { background: var(--accent); color: var(--accent-text); }
.box { background: var(--bg); border: 1px solid var(--line); border-radius: 16px; padding: 16px; margin-bottom: 14px; }
.warn { background: rgba(240,160,32,.2); border-radius: 10px; padding: 9px 12px; margin-bottom: 12px; }

.hero { display: grid; gap: 14px; grid-template-columns: 2fr 1fr; }
@media (max-width: 760px) { .hero { grid-template-columns: 1fr; } }
.hero > .box { margin: 0 0 14px; }
.now { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
.now .label { font-size: 13px; font-weight: 700; opacity: .9; }
.now .big { font-size: 25px; font-weight: 700; line-height: 1.25; margin: 4px 0 8px; }
.facts { display: flex; flex-wrap: wrap; gap: 6px 22px; }
.facts b { display: block; font-size: 20px; font-variant-numeric: tabular-nums; }
.facts span { font-size: 12.5px; opacity: .85; }
.progress { height: 8px; border-radius: 4px; background: rgba(255,255,255,.3); margin-top: 12px; overflow: hidden; }
.progress i { display: block; height: 100%; background: var(--accent-text); }

.nav { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
.days { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 6px; margin-bottom: 14px; }
.day { border: 1px solid var(--line); border-radius: 12px; background: var(--bg); padding: 8px 4px; text-align: center; }
.day b { display: block; }
.day span { display: block; font-size: 12px; color: var(--muted); min-height: 18px; }
.day.today { border: 2px solid var(--accent); }
.day[aria-pressed=true] { background: var(--accent); color: var(--accent-text); }
.day[aria-pressed=true] span { color: var(--accent-text); }

.line { display: grid; grid-template-columns: 64px 1fr; gap: 14px; }
.line .time { text-align: right; padding-top: 12px; font-variant-numeric: tabular-nums; }
.line .time b { display: block; font-size: 17px; }
.line .time span { color: var(--muted); font-size: 13px; }
.card { background: var(--bg); border: 1px solid var(--line); border-left: 6px solid #9aa8b9; border-radius: 12px; padding: 11px 14px; margin-bottom: 8px; min-width: 0; }
.card.lec { border-left-color: #f5b942; } .card.pr { border-left-color: #4bb4e0; } .card.lab { border-left-color: #6cc256; }
.card.is-now, .card.is-next { background: var(--accent-soft); }
.card.is-past { opacity: .65; }
.card .name { font-weight: 700; overflow-wrap: anywhere; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 5px; font-size: 13.5px; color: var(--muted); }
.room { font-weight: 700; color: var(--text); }
.chip { display: inline-block; border-radius: 6px; padding: 0 7px; font-size: 12px; font-weight: 700; color: #111; background: #b9c4d0; }
.chip.lec { background: #f5b942; } .chip.pr { background: #7ccbea; } .chip.lab { background: #9fdc8a; }
.gap { grid-column: 2; margin: 0 0 8px; padding: 6px 14px; border: 1px dashed var(--line); border-radius: 10px; font-size: 13px; color: var(--muted); }

.week { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 10px; align-items: start; }
.week .card { padding: 8px 10px; }
.week .name { font-size: 13.5px; }
.week .meta { font-size: 12.5px; gap: 2px 8px; }
.week h3.today { color: var(--accent); }

.subjects { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr)); gap: 12px; }
.subjects .box { margin: 0; }
dl { margin: 8px 0 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; font-size: 13.5px; }
dt { color: var(--muted); } dd { margin: 0; }
footer { margin-top: 18px; font-size: 13px; color: var(--muted); }

@media (prefers-reduced-motion: no-preference) {
  .anim button { transition: background-color .18s, color .18s, filter .18s; }
}
`;
