// ==========================================================
// BY ASSOCIATION — landing page (WIP)
// A white grid of small squares drawn only with dash lines.
// Some squares hold content, stacked like the reference site:
//   · one box with the name
//   · chapter boxes (the woven 1 and 2, in colour, four squares each, no text)
//   · article boxes (the titles of the articles)
//   · the Reddit question, with a field to join the conversation
//   · a few woven 0s as illustrations
// Each book has its own part of the page: Assigned first, Inverted under it.
// Inside its part everything is placed at random on every reload.
// ==========================================================

const SETTINGS = {
  maxColumns: 7,        // at most seven squares across, the same grid as the book pages
  phoneColumns: 4,
  zeros: 2,             // how many woven 0s to scatter
  seed: null,           // null = new arrangement every reload; a number freezes one you like
};

// strand colour + loop colour of each woven illustration (white page, coloured threads)
// (Book 01 is red and orange; Book 02 is red and purple)
const INKS = {
  assigned: [['red', 'orange'], ['orange', 'red']],
  inverted: [['red', 'purple'], ['purple', 'red']],
};

// colour a text box fills with on hover (the type goes white, or purple on orange)
const FILLS = ['purple', 'red', 'orange'];

// the boxes of each book. size 2 = four squares, size 1 = one square
const BOOKS_ON_PAGE = [
  { id: 'assigned', page: 'book.html', replies: 'ba-site-replies', zeros: ['0a', '0b', '0c'], boxes: [
    { kind: 'name', size: 2, fixed: true, href: 'book.html',
      lines: ['By Association', 'Assigned', 'A series of articles on gender, weaving and the value of craft.'] },
    { kind: 'chapter', size: 2, glyph: '1', ink: 0, href: 'book.html#ch1', label: 'Chapter One' },
    { kind: 'chapter', size: 2, glyph: '2', ink: 1, href: 'book.html#ch2', label: 'Chapter Two' },
    { kind: 'article', size: 1, href: 'book.html#sec-note',
      lines: ['Editor’s Note', 'Assigned'] },
    { kind: 'article', size: 1, href: 'book.html#ch1',
      lines: ['Textiles: The Art of Women’s Work', 'Brenda Lin, 2020'] },
    { kind: 'article', size: 1, href: 'book.html#ch2',
      lines: ['“Pictures made of wool”', 'T’ai Smith, 2002'] },
    { kind: 'reddit', size: 2, href: 'book.html#thread-assigned',
      lines: ['A conversation in Reddit', 'Why is weaving traditionally considered to be a woman’s job, while other forms of craftsmanship are not?', '17 replies'],
      loops: ['woman’s job'] },
  ] },
  { id: 'inverted', page: 'book2.html', replies: 'ba-site-replies-inverted', zeros: ['0c', '0c'], boxes: [
    { kind: 'name', size: 2, fixed: true, href: 'book2.html',
      lines: ['By Association', 'Inverted', 'A series of articles on gender, weaving and the value of craft.'] },
    { kind: 'chapter', size: 2, glyph: '3', ink: 0, href: 'book2.html#ch3', label: 'Chapter Three' },
    { kind: 'chapter', size: 2, glyph: '4', ink: 1, href: 'book2.html#ch4', label: 'Chapter Four' },
    { kind: 'article', size: 1, href: 'book2.html#sec-note',
      lines: ['Editor’s Note', 'Inverted'] },
    { kind: 'article', size: 1, href: 'book2.html#ch3',
      lines: ['Kente Weaving among Akan and Ewe Peoples of Ghana', 'Oguamanam & Yeboah-Appiah, 2024'] },
    { kind: 'article', size: 1, href: 'book2.html#ch4',
      lines: ['Continuity and Change', 'Amanor-Wilks, 2023'] },
    { kind: 'reddit', size: 2, href: 'book2.html#thread-inverted',
      lines: ['A conversation in Reddit', 'Why is weaving traditionally considered to be a woman’s job, while other forms of craftsmanship are not?', '7 replies'],
      loops: ['woman’s job'] },
  ] },
];

const SEED = SETTINGS.seed ?? Math.floor(Math.random() * 1e9);
const grid = document.getElementById('grid');

function random(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glyphSVG(name, strand, loop) {
  const g = GLYPHS[name];
  if (!g) return '';
  return `<svg viewBox="${g.vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style="--strand:var(--${strand});--loop:var(--${loop})">` +
    `<g class="strands">${g.d.map(d => `<path d="${d}"/>`).join('')}</g>` +
    `<g class="loops">${g.loops.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function build() {
  const W = grid.getBoundingClientRect().width;   // the real width the grid has (scrollbar or not)
  const H = window.innerHeight;
  const phone = W < 700;

  // true squares, at most seven across (fewer on a small screen)
  const cols = phone ? SETTINGS.phoneColumns : Math.min(SETTINGS.maxColumns, Math.max(4, Math.floor(W / 170)));
  const size = W / cols;
  const fitRows = Math.floor(H / size);         // rows fully on screen

  const rand = random(SEED);

  // one part of the page for each book
  const placed = [];
  let contentEnd = 0;
  BOOKS_ON_PAGE.forEach(book => {
    // what goes in it: the boxes + a few woven 0s (fewer on smaller screens, so all fit)
    const items = book.boxes.map(b => ({ ...b, book, size: phone ? (b.kind === 'reddit' ? 4 : 2) : b.size }));
    const base = items.reduce((n, it) => n + it.size * it.size, 0);
    const capacity = fitRows * cols;
    let zeros = SETTINGS.zeros;
    while (!phone && zeros > 0 && (base + zeros * 4) * 1.3 > capacity) zeros--;
    const zeroNames = [...book.zeros].sort(() => rand() - 0.5);
    for (let z = 0; z < zeros; z++) items.push({ kind: 'zero', book, size: 2, glyph: zeroNames[z % zeroNames.length], ink: z % 2 });

    // boxes only go in rows that are fully on screen, so nothing is cut off
    const cellsNeeded = items.reduce((n, it) => n + it.size * it.size, 0);
    let rowsHere = fitRows;
    while (rowsHere * cols < cellsNeeded * 1.25) rowsHere++;   // not enough room: add a row at a time

    // place boxes without overlapping, preferring spots that don't touch another box
    let here;
    for (let attempt = 0; attempt < 30; attempt++) {
      here = place(items, cols, rowsHere, rand);
      if (here) break;
      rowsHere++;
    }
    here.forEach(p => placed.push({ ...p, r: p.r + contentEnd }));
    contentEnd += rowsHere;
  });
  const rows = Math.max(Math.ceil(H / size), contentEnd);
  grid.style.setProperty('--cols', cols);
  grid.style.setProperty('--size', `${size}px`);

  // coloured lines, like cloth: each horizontal line is one weft colour,
  // each vertical line one warp colour, never the same as its neighbour
  const LINE_COLOURS = ['red', 'orange', 'purple'];
  const pickLine = prev => { const o = LINE_COLOURS.filter(c => c !== prev); return o[Math.floor(rand() * o.length)]; };
  const weft = []; for (let r = 0; r <= rows; r++) weft.push(pickLine(weft[r - 1]));
  const warp = []; for (let c = 0; c <= cols; c++) warp.push(pickLine(warp[c - 1]));
  // every square draws its top and left line; the squares along the right and
  // bottom edges also draw the closing line, so the grid has a full frame
  const lines = (el, r, c, s = 1) => {
    el.style.setProperty('--top', `var(--${weft[r]})`);
    el.style.setProperty('--left', `var(--${warp[c]})`);
    if (c + s === cols) { el.classList.add('edge-r'); el.style.setProperty('--right', `var(--${warp[cols]})`); }
    if (r + s === rows) { el.classList.add('edge-b'); el.style.setProperty('--bottom', `var(--${weft[rows]})`); }
  };

  const taken = new Set();
  placed.forEach(p => { for (let r = 0; r < p.size; r++) for (let c = 0; c < p.size; c++) taken.add(`${p.r + r},${p.c + c}`); });

  const frag = document.createDocumentFragment();
  // empty squares: just the dash lines
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (taken.has(`${r},${c}`)) continue;
    const t = document.createElement('div');
    t.className = 'tile tile--empty';
    t.style.gridArea = `${r + 1} / ${c + 1} / span 1 / span 1`;
    t.style.setProperty('--fill', `var(--${LINE_COLOURS[Math.floor(rand() * 3)]})`);
    lines(t, r, c);
    frag.appendChild(t);
  }
  // content boxes
  placed.forEach((p, i) => { const el = box(p, i); lines(el, p.r, p.c, p.size); frag.appendChild(el); });
  grid.replaceChildren(frag);
  fitNumbers();
}

function place(items, cols, rows, rand) {
  const occ = Array.from({ length: rows }, () => Array(cols).fill(false));
  const free = (r, c, s) => {
    if (r + s > rows || c + s > cols) return false;
    for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) if (occ[r + i][c + j]) return false;
    return true;
  };
  const touches = (r, c, s) => {
    for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) {
      const rr = r + i, cc = c + j;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && occ[rr][cc]) return true;
    }
    return false;
  };
  const mark = (r, c, s) => { for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) occ[r + i][c + j] = true; };

  const out = [];
  // the name always sits top left
  const order = [...items].sort((a, b) => (b.fixed ? 1 : 0) - (a.fixed ? 1 : 0) || (b.size - a.size) || rand() - 0.5);
  for (const it of order) {
    let spot = null;
    if (it.fixed) spot = [0, 0];
    else {
      const spots = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (free(r, c, it.size)) spots.push([r, c]);
      const calm = spots.filter(([r, c]) => !touches(r, c, it.size));
      const pool = calm.length ? calm : spots;
      if (!pool.length) return null;
      spot = pool[Math.floor(rand() * pool.length)];
    }
    mark(spot[0], spot[1], it.size);
    out.push({ ...it, r: spot[0], c: spot[1] });
  }
  return out;
}

// a small arrow in the top right corner of every box you can click
const ARROW = '<svg class="go" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 L16 4 M7 4 H16 V13"/></svg>';

function box(p, i) {
  const el = document.createElement(p.href ? 'a' : 'div');
  el.className = `tile tile--${p.kind} tile--s${p.size} tile--${p.book.id}`;
  el.style.gridArea = `${p.r + 1} / ${p.c + 1} / span ${p.size} / span ${p.size}`;
  if (p.href) el.href = p.href;
  const go = p.href ? ARROW : '';
  if (p.glyph) {
    // numbers: just the woven drawing, filling the box, no text
    const [strand, loop] = INKS[p.book.id][p.ink % 2];
    el.innerHTML = `<div class="art">${glyphSVG(p.glyph, strand, loop)}</div>${go}`;
    if (p.label) el.setAttribute('aria-label', p.label);
    el.style.setProperty('--fill', `var(--${strand})`);
    return el;
  }
  const fill = p.kind === 'name' ? 'red' : FILLS[i % FILLS.length];
  el.style.setProperty('--fill', `var(--${fill})`);
  el.style.setProperty('--on', fill === 'orange' ? 'var(--purple)' : '#fff');
  if (p.kind === 'reddit') {
    // the question, and a field to add your own reply (it opens the thread with your reply in it)
    // only the circled words are in italic, with the orange line around them
    let q = esc(p.lines[1]);
    (p.loops || []).forEach(w => { q = q.replace(w, `<span class="loop">${w}</span>`); });
    el.innerHTML = `<div class="stack"><span class="l0">${esc(p.lines[0])}</span><span class="q">${q}</span>` +
      `<span class="l2">${esc(p.lines[2])}</span></div>` +
      `<form class="reply"><input name="r" type="text" placeholder="Join the conversation" autocomplete="off" aria-label="Your reply"><button type="submit">Post</button></form>${go}`;
    const form = el.querySelector('form');
    form.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); form.r.focus(); });
    form.querySelector('button').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); form.requestSubmit(); });   // (once, not twice)
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = form.r.value.trim();
      if (!text) { form.r.focus(); return; }
      try {
        const mine = JSON.parse(localStorage.getItem(p.book.replies) || '[]');
        mine.push({ user: 'You', text, t: Date.now() });
        localStorage.setItem(p.book.replies, JSON.stringify(mine));
      } catch (err) {}
      location.href = `${p.book.page}?reply=${encodeURIComponent(text)}#join`;
    });
    return el;
  }
  el.innerHTML = `<div class="stack">${p.lines.map((l, i) => `<span class="l${i}">${esc(l)}</span>`).join('')}</div>${go}`;
  return el;
}

// every number the same size: scale each drawing by the number itself (not its loops)
// and centre it, so a 1, a 2 and a 0 all stand exactly as tall in their box
function fitNumbers() {
  grid.querySelectorAll('.art svg').forEach(svg => {
    const b = svg.querySelector('.strands').getBBox();
    const side = Math.max(b.height, b.width);
    svg.setAttribute('viewBox', `${b.x + b.width / 2 - side / 2} ${b.y + b.height / 2 - side / 2} ${side} ${side}`);
  });
}

build();

// rebuild whenever the page width changes — also when a scrollbar appears or goes,
// so the last column (and its line on the right) always sits fully on screen
let resizeTimer, lastWidth = grid.getBoundingClientRect().width;
new ResizeObserver(() => {
  const w = grid.getBoundingClientRect().width;
  if (Math.abs(w - lastWidth) < 1) return;
  lastWidth = w;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(build, 120);
}).observe(grid);
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 120); });
