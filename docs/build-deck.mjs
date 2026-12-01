// Builds docs/deck.html (one 16:9 slide per "---" section of PITCH_DECK.md); print it to PDF with Chrome.
// Usage: node docs/build-deck.mjs && chrome --headless --print-to-pdf=docs/BoloSathi-Pitch-Deck.pdf docs/deck.html
import fs from 'node:fs';

const md = fs.readFileSync(new URL('../PITCH_DECK.md', import.meta.url), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>');

function slide(block, i) {
  const out = [];
  let list = false, table = false;
  const close = () => { if (list) out.push('</ul>'); if (table) out.push('</table>'); list = table = false; };
  for (const line of block.trim().split('\n')) {
    if (line.startsWith('|')) {
      if (/^\|[-\s|]+\|$/.test(line)) continue;
      if (!table) { close(); out.push('<table>'); table = true; }
      const cells = line.slice(1, -1).split('|').map((c) => inline(c.trim()));
      const tag = out.at(-1) === '<table>' ? 'th' : 'td';
      out.push('<tr>' + cells.map((c) => `<${tag}>${c}</${tag}>`).join('') + '</tr>');
    } else if (line.startsWith('- ')) {
      if (!list) { close(); out.push('<ul>'); list = true; }
      out.push(`<li>${inline(line.slice(2))}</li>`);
    } else {
      close();
      const h = line.match(/^(#{1,3}) (.*)/);
      if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
      else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
  }
  close();
  return `<section class="slide${i === 0 ? ' title' : ''}">${out.join('\n')}<footer>BoloSathi · बोलो साथी</footer></section>`;
}

const css = `@page { size: 13.333in 7.5in; margin: 0; }
body { margin: 0; font-family: system-ui, -apple-system, "Noto Sans", "Noto Sans Devanagari", sans-serif; color: #1b1f33; }
.slide { width: 13.333in; height: 7.5in; box-sizing: border-box; padding: .55in .7in; page-break-after: always; position: relative; background: #fbf6ee; overflow: hidden; }
.slide::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: .18in; background: linear-gradient(#ff8a1f, #1f2a5a); }
.title { background: #1f2a5a; color: #fff; display: flex; flex-direction: column; justify-content: center; }
.title h1 { font-size: 54pt; margin: 0 0 6pt; color: #fff; } .title h3 { color: #ffb347; font-size: 22pt; margin: 0 0 24pt; font-weight: 600; }
.title li { font-size: 17pt; } .title code { background: rgba(255,255,255,.15); color: #fff; }
h2 { font-size: 30pt; margin: 0 0 16pt; color: #1f2a5a; } h1 { font-size: 34pt; color: #1f2a5a; margin: 0 0 12pt; }
ul { margin: 0; padding-left: 22pt; } li { font-size: 15.5pt; line-height: 1.38; margin: 0 0 7pt; }
b { color: #c25a00; } .title b { color: #ffb347; }
code { font-family: ui-monospace, Menlo, monospace; font-size: .9em; background: #efe6d6; padding: 1pt 4pt; border-radius: 4pt; }
table { border-collapse: collapse; width: 100%; font-size: 11pt; margin-bottom: 10pt; } th { background: #1f2a5a; color: #fff; text-align: left; }
th, td { padding: 5pt 7pt; border-bottom: 1px solid #e3d8c4; vertical-align: top; }
footer { position: absolute; bottom: .25in; right: .7in; font-size: 10pt; color: #8a8fa8; } .title footer { color: #aab; }`;

const slides = md.split(/\n---\n/).map(slide).join('\n');
fs.writeFileSync(new URL('./deck.html', import.meta.url), `<!DOCTYPE html><html><head><meta charset="utf-8"><title>BoloSathi Pitch Deck</title><style>${css}</style></head><body>${slides}</body></html>`);
console.log('wrote docs/deck.html');
