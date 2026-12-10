// ==========================================================
// BY ASSOCIATION — builds a book as one modular grid of squares
// from content.js. Open book.html#assigned or book.html#inverted
// (book.html#ch1 … #ch4 jumps straight to a chapter).
// ==========================================================

const grid = document.getElementById('grid');
// original pixel size of each image: only large ones get a big (2 × 2) square, so nothing is blurry
const IMG_SIZE = {"b1/i-006-000.jpg":[1486,1485],"b1/i-006-001.jpg":[913,916],"b1/i-007-002.jpg":[1781,1781],"b1/i-007-003.jpg":[1560,1560],"b1/i-008-004.jpg":[987,1451],"b1/i-011-005.jpg":[581,1155],"b1/i-011-006.jpg":[874,1272],"b1/i-012-007.jpg":[1020,1021],"b1/i-012-008.jpg":[696,693],"b1/i-013-009.jpg":[1289,1075],"b1/i-016-010.jpg":[743,693],"b1/i-016-011.jpg":[1440,1344],"b1/i-016-012.jpg":[1113,1203],"b1/i-016-013.jpg":[1131,1057],"b1/i-017-014.jpg":[1343,1788],"b2/i-006-000.jpg":[1304,1308],"b2/i-006-001.jpg":[636,636],"b2/i-008-002.jpg":[671,665],"b2/i-008-003.jpg":[916,500],"b2/i-009-004.jpg":[718,665],"b2/i-009-005.jpg":[432,400],"b2/i-009-006.jpg":[711,658],"b2/i-009-007.jpg":[678,633],"b2/i-013-008.jpg":[421,724],"b2/i-014-009.jpg":[725,725],"b2/i-014-011.jpg":[983,983],"b2/i-015-013.jpg":[2360,3009],"b2/i-017-014.jpg":[856,455]};
// each book has its own page: book.html is Assigned, book2.html is Inverted (it sets window.BOOK)
const THIS_BOOK = window.BOOK || 'assigned';
const SHOWN = [THIS_BOOK];
const OTHER = THIS_BOOK === 'assigned' ? ['Inverted', 'book2.html'] : ['Assigned', 'book.html'];
const CHAPTER_BOOK = { 1: 'assigned', 2: 'assigned', 3: 'inverted', 4: 'inverted' };

// words that carry a gender association — lit up by "Show associations"
const ASSOC = /\b(women’s|women's|men’s|men's|women|woman’s|woman's|woman|men|man’s|man|male|female|feminine|feminized|femininity|masculine|masculinity|girls|girl|boys|gender|gendered|wives|wife|husband|mother|father|grandmother|daughters?|sons?|her|his|she|he)\b/gi;

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function rich(text, loops = []) {
  let html = esc(text);
  loops.forEach(w => {
    html = html.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), m => `<span class="loop">${m}</span>`);
  });
  // keep a circled word and the punctuation after it together, so a "?" never sits alone on a line
  html = html.replace(/([“‘"']?)(<span class="loop">[^<]*<\/span>)((?:\s*[?!.,;:”’"'])*)/g, (all, a, loop, b) => (a || b) ? `<span class="nw">${a}${loop}${b}</span>` : all);
  // gendered words (skip inside the loop spans' tags)
  return html.replace(/(<[^>]+>)|([^<]+)/g, (all, tag, txt) => tag ? tag : txt.replace(ASSOC, '<span class="assoc">$1</span>'));
}

// the words the orange line circles in each big quote (the ones from the book are kept;
// the others are picked here and are easy to change)
const QUOTE_LOOPS = {
  'The idea of textiles': ['art medium', 'women\'s work'],
  '“Ethnographic parallels': ['decorating', 'functional'],
  'In weaving, image': ['image and surface', 'inseparable'],
};
function quoteLoops(m) {
  if (m.loops && m.loops.length) return m.loops;
  const k = Object.keys(QUOTE_LOOPS).find(k => m.c.startsWith(k));
  return k ? QUOTE_LOOPS[k] : [];
}

// strand colour, loop colour for the woven numbers (lines on white)
// the chapter numbers, as in the books: chapters 1 and 2 (Book 01) are red and orange,
// chapters 3 and 4 (Book 02) red and purple — [strand colour, loop colour]
const NUM_INK = { assigned: ['red', 'orange'], inverted: ['red', 'purple'] };

function wovenSVG(name, loopColour, strandColour = 'red') {
  const g = GLYPHS[name];
  if (!g) return '';
  return `<svg class="woven" viewBox="${g.vb}" preserveAspectRatio="xMidYMid meet" style="--sw:${g.sw};--loop:var(--${loopColour});--strand:var(--${strandColour})" aria-hidden="true">` +
    `<g class="strands">${g.d.map(d => `<path d="${d}"/>`).join('')}</g>` +
    `<g class="loops">${g.loops.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
}

function mod(type, html, extra = {}) {
  const el = document.createElement(extra.tag || 'section');
  el.className = `mod mod--${type} is-hidden ${extra.cls || ''}`;
  if (extra.id) el.id = extra.id;
  if (extra.brk) el.dataset.break = '1';     // starts on a new row
  if (extra.under) el.dataset.under = '1';   // sits right under the box before it
  if (extra.beside) el.dataset.beside = '1'; // sits right next to the box before it (or under it)
  el.dataset.shapes = (extra.shapes || [extra.size || '1x1']).join(',');   // shapes it may take on the full grid (columns x rows), best first
  el.dataset.sizeS = extra.sizeS || '1x1';    // on a small screen
  if (extra.filler) el.dataset.filler = '1';  // only placed where it fills a gap
  if (extra.style) el.setAttribute('style', extra.style);
  el.innerHTML = html;
  return el;
}

function label(left, right) {
  return `<div class="label"><span>${left}</span><span>${right}</span></div>`;
}

const SHORT = { textiles: 'Textiles — Lin', wool: 'Pictures made of Wool — Smith', kente: 'Kente Weaving — Oguamanam & Yeboah-Appiah', bonwire: 'Continuity and Change — Amanor-Wilks' };
function shortTitle(s) { return SHORT[s.id] || s.title; }

function letterSVG(k, loopColour) {
  const g = (typeof LETTERS !== 'undefined' ? LETTERS : {})[k];
  if (!g) return '';
  return `<svg class="woven" viewBox="${g.vb}" preserveAspectRatio="xMidYMid meet" style="--loop:var(--${loopColour})" aria-hidden="true">` +
    `<g class="strands">${g.d.map(d => `<path d="${d}"/>`).join('')}</g><g class="loops">${g.loops.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
}

// ---------------- build one book ----------------

function build(book) {
  document.body.className = `book--${book.id}`;
  document.title = `By Association — ${book.title}`;
  const mark = document.getElementById('mark-title'); if (mark) mark.textContent = book.title;
  document.querySelectorAll('.head__books a').forEach(a =>
    a.toggleAttribute('aria-current', a.dataset.book === book.id) || a.setAttribute('aria-current', a.dataset.book === book.id ? 'page' : 'false'));
  document.querySelectorAll('.head__books a').forEach(a => { if (a.dataset.book !== book.id) a.removeAttribute('aria-current'); });

  const out = [];
  const loopColour = book.colour;          // orange for Book 01, purple for Book 02
  const zero = book.id === 'assigned' ? '0a' : '0c';

  // the cover, split over two squares like the book: the name (with the orange line that
  // circles it and runs down) in one, the red half of the cover right under it
  // (in Inverted the name is written by the purple line itself: see coverScript)
  const written = book.id === 'inverted';
  out.push(mod('title', `<div class="name"><span>By Association</span><span class="nm${written ? ' nm--written' : ''}">${esc(book.title)}</span></div>` +
    (written ? '' : `<svg class="cover-line" aria-hidden="true"><path/></svg>`), { size: '2x2', sizeS: '2x2' }));
  const bk = book.id === 'assigned' ? 'b1' : 'b2';
  out.push(mod('plate', `<img src="assets/books/${bk}_plate1.svg" alt="Cover of ${book.title}">`,
    { cls: 'mod--cover', size: '2x2', sizeS: '2x2', under: true }));
  // the inner cover print, bled over nine squares
  out.push(mod('plate', `<img src="assets/books/${bk}_plate2.svg" alt="Inner cover print of ${book.title}">`,
    { cls: 'mod--print', shapes: ['3x3', '2x2'], sizeS: '2x2' }));

  // editor's note (intro) — accent squares
  book.intro.forEach((para, i) => {
    chunk(para).forEach((c, j, all) => {
      out.push(mod('text', label(i === 0 ? 'About the series' : 'Editor’s Note', `${String(j + 1).padStart(2, '0')} | ${String(all.length).padStart(2, '0')}`) + `<p>${rich(c)}</p>`,
        { cls: 'mod--note', id: i === 1 && j === 0 ? 'sec-note' : '', shapes: textShapes(c) }));
      out[out.length - 1].dataset.section = i === 0 ? 'series' : 'note';
    });
  });

  // stories
  let quoteAll = 0;
  book.stories.forEach(story => {
    // the chapter number as in the book: 0 + number, each drawn in lines over four squares
    // the 0 and the chapter number always sit together: side by side, or one on top of the other
    const [strand, loop] = NUM_INK[book.id] || NUM_INK.assigned;
    out.push(mod('num', wovenSVG(zero, loop, strand), { cls: 'mod--big', id: `ch${story.chapter}`, shapes: ['2x2', '3x3'], sizeS: '1x1' }));
    out.push(mod('num', wovenSVG(story.chapter, loop, strand), { cls: 'mod--big', shapes: ['2x2', '3x3'], sizeS: '1x1', beside: true }));
    out.push(mod('story', `<span class="pages">Chapter ${story.chapter.padStart(2, '0')}</span><h2>${storyTitle(story)}</h2><span class="by">By ${esc(story.author)}. ${esc(story.published)}</span>`, { shapes: ['2x2', '3x3'], sizeS: '2x1' }));

    const textTotal = story.flow.filter(m => m.t === 'text').reduce((n, m) => n + m.c.length, 0);
    let textNo = 0, imageNo = 0;

    story.flow.forEach(m => {
      if (m.t === 'text') {
        m.c.forEach(c => {
          textNo++;
          out.push(mod('text', label(esc(shortTitle(story)), `${String(textNo).padStart(2, '0')} | ${String(textTotal).padStart(2, '0')}`) + `<p>${rich(c)}</p>`, { shapes: textShapes(c) }));
          out[out.length - 1].dataset.section = story.id;
        });
      } else if (m.t === 'quote') {
        // most pull quotes stand on their side (hover to read them flat); every fourth lies flat
        const turn = quoteAll % 4 !== 3;
        quoteAll++;
        const size = m.c.split(' ').length > 30 ? '5.6cqi' : '7.4cqi';
        out.push(mod('quote', `<blockquote>${rich(m.c, quoteLoops(m))}</blockquote>`,
          { cls: turn ? 'turn' : 'fill', style: `--qsize:${size}`, shapes: ['3x3', '2x2'], sizeS: '2x2' }));
      } else if (m.t === 'aside') {
        out.push(mod('aside', `<p>${rich(m.c)}</p>`, { shapes: ['2x2'], sizeS: '1x1' }));
      } else if (m.t === 'image') {
        // pictures sit in four squares, like in the publication; the large ones in nine
        // (the caption shows when you hover over the picture)
        const [iw, ih] = IMG_SIZE[m.src] || [1, 1];
        const big = Math.max(iw, ih) >= 1400 && imageNo % 3 === 0;
        imageNo++;
        out.push(mod('image', `<span class="tag"></span>` +
          `<img src="assets/books/${m.src}" alt="${esc(m.cap)}" loading="lazy"><figcaption>${esc(m.cap)}</figcaption>`,
          { tag: 'figure', cls: big ? 'mod--big' : '', shapes: big ? ['3x3', '2x2'] : ['2x2', '3x3'], sizeS: big ? '2x2' : '1x1' }));
      } else if (m.t === 'line') {
        // Book 02's purple line: it comes in from the left, writes the sentence and leaves on the right
        if (book.id === 'inverted' && window.LINES?.[m.name]) out.push(lineBand(m.name));
      } else if (m.t === 'stat') {
        out.push(mod('stat', `<span class="big" data-count="${m.big}">${m.big}</span><p>${rich(m.label)}</p>`, { size: '2x1', sizeS: '2x1' }));
      } else if (m.t === 'split') {
        // one thread for every woman and girl, like the diagram in the book
        const ink = ['red', 'purple', 'grey'];
        const threads = m.parts.map((p, i) => [p, ink[i]]).reverse();
        out.push(mod('split', `<div class="warp">${threads.map(([p, c]) => `<div style="flex:${p[0]}" class="is-${c}"><b>${'<i></i>'.repeat(+p[0])}</b><span>${p[0]} ${p[1]}</span></div>`).join('')}</div>` +
          `<p>${rich(m.label)}</p>`, { shapes: ['2x2'], sizeS: '1x1' }));
      }
    });
  });

  // the Reddit conversation
  const r = book.reddit;
  out.push(mod('thread', `<span class="label"><span>A conversation in Reddit</span><span></span></span>` +
    `<p class="q">${rich(r.question, r.loops)}</p><span class="go">${r.comments.length} replies ↓</span>`,
    { id: `thread-${book.id}`, cls: 'mod--big', size: '3x3', sizeS: '2x2' }));
  r.comments.forEach(c => out.push(commentMod(c)));
  // your own replies (typed here or on the landing page), then a box to add one
  myReplies().forEach(c => out.push(commentMod(c, 'mine')));
  out.push(joinMod());

  // the inner back cover closes the book
  out.push(mod('plate', `<img src="assets/books/${bk}_plate20.svg" alt="Inner back cover print of ${book.title}">`,
    { cls: 'mod--print', shapes: ['3x3', '2x2'], sizeS: '2x2' }));
  // small squares that close the last row: back to the start, all the articles, join in
  [['↑', 'Back to the beginning', '#top'], ['→', `Read ${OTHER[0]}`, OTHER[1]], ['↖', 'Landing page', 'index.html'], ['+', 'Join the conversation', '#join'],
   ...book.stories.map(st => [st.chapter.padStart(2, '0'), st.title, `#ch${st.chapter}`])].forEach(([g, t, href]) =>
    out.push(mod('end', `<a href="${href}"><b>${g}</b><span>${t}</span></a>`, { filler: true, shapes: ['2x2', '3x3', '2x1', '1x1', '1x2'] })));

  grid.replaceChildren(...out);
  buildRail(book);
  buildNav(book);
  afterBuild();
}

// ---------------- the conversation: comments, your replies, the box to join in ----------------
const REPLIES_KEY = THIS_BOOK === 'assigned' ? 'ba-site-replies' : `ba-site-replies-${THIS_BOOK}`;

function commentMod(c, cls = '') {
  return mod('comment', `<span class="user">${esc(c.user)}</span><p>${rich(c.text)}</p>`,
    { cls, shapes: commentSize(c.text)[0], sizeS: commentSize(c.text)[1] });
}

// a short comment takes one square, a longer one lies across two, then four, the longest nine
function commentSize(text) {
  const n = text.split(/\s+/).length;
  return n > 80 ? [['3x3'], '2x2'] : n > 35 ? [['2x2', '3x3'], '2x1'] : [['2x2', '3x3'], n > 12 ? '2x1' : '1x1'];
}
// text: a short passage lies across two squares, a full one takes four (or nine, for more air)
function textShapes(t) { return ['2x2', '3x3']; }

function myReplies() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(REPLIES_KEY) || '[]'); } catch (e) {}
  // a reply posted from the landing page arrives in the address
  const fromLanding = new URLSearchParams(location.search).get('reply');
  if (fromLanding) {
    if (!list.some(x => x.text === fromLanding)) {
      list.push({ user: 'You', text: fromLanding, t: Date.now() });
      try { localStorage.setItem(REPLIES_KEY, JSON.stringify(list)); } catch (e) {}
    }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  return list.map(x => ({ user: x.user || 'You', text: x.text, depth: 0 }));
}

function joinMod() {
  const el = mod('join', label('Join the conversation', '') +
    `<form><textarea name="r" placeholder="Add your reply" aria-label="Your reply"></textarea><button type="submit">Post</button></form>`,
    { id: 'join', shapes: ['2x2', '3x3', '2x1'], sizeS: '2x1' });
  const form = el.querySelector('form');
  form.r.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = form.r.value.trim();
    if (!text) { form.r.focus(); return; }
    try {
      const list = JSON.parse(localStorage.getItem(REPLIES_KEY) || '[]');
      list.push({ user: 'You', text, t: Date.now() });
      localStorage.setItem(REPLIES_KEY, JSON.stringify(list));
    } catch (err) {}
    const c = commentMod({ user: 'You', text, depth: 0 }, 'mine');
    c.classList.remove('is-hidden');
    el.before(c);
    form.r.value = '';
    pack();
    markEdges();
    drawRings();
  });
  return el;
}

// ---------------- the index rail ----------------
function buildRail(book) {
  // [number, short label (vertical), full label (horizontal), target]
  const items = [
    ['00', 'Note', 'Editor’s Note', 'sec-note'],
    ...book.stories.map(s => [s.chapter.padStart(2, '0'), RAIL_SHORT[s.id], SHORT_NAV[s.id], `ch${s.chapter}`]),
    ['—', 'Reddit', 'A conversation in Reddit', `thread-${book.id}`],
  ];
  const rail = document.getElementById('rail');
  if (!rail) return;                                  // no navigation bars: the squares bleed to every edge
  rail.innerHTML = `<a class="rail__book" href="#top">${book.no}</a>` + items.map(([n, short, full, id]) =>
    `<a class="rail__item" href="#${id}" data-target="${id}" title="${esc(full)}"><span><b>${n}</b><i class="s">${esc(short)}</i><i class="f">${esc(full)}</i></span></a>`).join('');
  rail.querySelector('.rail__book').onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); };
  rail.querySelectorAll('.rail__item').forEach(a => a.onclick = e => {
    e.preventDefault();
    document.getElementById(a.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  spy();
}

// ---------------- the navigation ----------------
// One square of the grid (a quarter of a four-square box) that runs along with you in the
// corner and says where you are. Click it and three more squares slide out from behind it:
// two on top of two, together exactly the size of a four-square box.
//
//    1 2        1, 2, 3  the other places you can go
//    3 N        N        the navigation square itself
//
let navItems = [];
function buildNav(book) {
  document.getElementById('navsq')?.remove();
  const chapter = st => ({ label: `Chapter ${st.chapter.padStart(2, '0')}`, title: SHORT_NAV[st.id] || st.title, to: `ch${st.chapter}` });
  navItems = [
    { label: 'Index', title: 'Landing page', href: 'index.html' },
    { label: book.title, title: 'Editor’s Note', to: 'sec-note', start: true },
    ...book.stories.map(chapter),
    { label: `${book.reddit.comments.length} replies`, title: 'A conversation in Reddit', to: `thread-${book.id}` },
  ];
  const nav = document.createElement('nav');
  nav.id = 'navsq'; nav.className = 'navsq'; nav.setAttribute('aria-label', 'Sections');
  nav.innerHTML = [1, 2, 3].map(n => `<a class="nsq nsq--${n}" tabindex="-1"><small></small><span></span></a>`).join('') +
    '<button class="nsq nsq--btn" type="button" aria-expanded="false" aria-label="Navigation"><i class="plus" aria-hidden="true"></i><small></small><span></span></button>';
  document.body.appendChild(nav);
  // the lines of the squares, in the colours of the cloth
  nav.querySelectorAll('.nsq').forEach((el, i) => {
    el.style.setProperty('--top', `var(--${LINE_COLOURS[(i >> 1) % 3]})`);
    el.style.setProperty('--left', `var(--${LINE_COLOURS[(i % 2 + 1) % 3]})`);
    el.style.setProperty('--fill', `var(--${['purple', 'orange', 'orange', 'red'][i]})`);
    el.style.setProperty('--on', i === 1 || i === 2 ? 'var(--purple)' : '#fff');
  });
  nav.querySelector('.nsq--btn').onclick = () => navOpen(!nav.classList.contains('is-open'));
  nav.addEventListener('click', e => {
    const a = e.target.closest('a.nsq');
    if (!a) return;
    const to = a.dataset.to;
    navOpen(false);
    if (!to) return;                       // the landing page: an ordinary link
    e.preventDefault();
    document.getElementById(to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  navSize();
  navUpdate();
}
function navOpen(open) {
  const nav = document.getElementById('navsq');
  if (!nav) return;
  nav.classList.toggle('is-open', open);
  nav.querySelector('.nsq--btn').setAttribute('aria-expanded', open);
  nav.querySelectorAll('a.nsq').forEach(a => a.tabIndex = open ? 0 : -1);
}
document.addEventListener('click', e => { if (!e.target.closest('#navsq')) navOpen(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') navOpen(false); });

// one navigation square = one square of the grid (a third of the screen on a phone)
function navSize() {
  const cols = parseInt(getComputedStyle(grid).getPropertyValue('--cols')) || 4;
  const w = grid.getBoundingClientRect().width;
  document.documentElement.style.setProperty('--sq', `${cols >= 5 ? w / cols : w / 3}px`);
}
let navNow = null;
function navUpdate() {
  const nav = document.getElementById('navsq');
  if (!nav) return;
  const shown = scrollY > innerHeight * 0.5;
  nav.classList.toggle('is-shown', shown);
  if (!shown) navOpen(false);
  // where are you? the last section that has passed the middle of the screen
  let current = navItems.find(it => it.start), best = -Infinity;
  navItems.forEach(it => {
    const y = it.to && document.getElementById(it.to)?.getBoundingClientRect().top;
    if (typeof y === 'number' && y < innerHeight * 0.45 && y >= best) { best = y; current = it; }
  });
  if (current === navNow) return;          // nothing new to write: keeps the scrolling smooth
  navNow = current;
  const write = (el, it) => { el.querySelector('small').textContent = it.label; el.querySelector('span').textContent = it.title; };
  write(nav.querySelector('.nsq--btn'), current);
  navItems.filter(it => it !== current && !it.start).slice(0, 3).forEach((it, i) => {
    const a = nav.querySelector(`.nsq--${i + 1}`);
    write(a, it);
    a.href = it.href || `#${it.to}`;
    if (it.to) a.dataset.to = it.to; else delete a.dataset.to;
  });
}
let navTick = false;
addEventListener('scroll', () => {
  if (navTick) return;
  navTick = true;
  requestAnimationFrame(() => { navTick = false; navUpdate(); });
}, { passive: true });
addEventListener('resize', () => setTimeout(() => { navSize(); navUpdate(); }, 200));

const RAIL_SHORT = { textiles: 'Textiles', wool: 'Wool', kente: 'Kente', bonwire: 'Bonwire' };
const SHORT_NAV = { textiles: 'Textiles: The Art of Women’s Work', wool: '“Pictures made of wool”', kente: 'Kente Weaving', bonwire: 'Continuity and Change' };

// which section are we in? that label turns horizontal
function spy() {
  const items = [...document.querySelectorAll('.rail__item')];
  let current = null;
  items.forEach(a => {
    const el = document.getElementById(a.dataset.target);
    if (el && el.getBoundingClientRect().top < innerHeight * 0.45) current = a;
  });
  const before = document.querySelector('.rail__item.is-on');
  items.forEach(a => a.classList.toggle('is-on', a === current));
  if (current && current !== before && innerWidth > 640) {
    clearTimeout(spy.t);
    items.forEach(a => a.classList.remove('flash'));
    current.classList.add('flash');
    spy.t = setTimeout(() => current.classList.remove('flash'), 1600);
  }
  if (current && innerWidth <= 640) current.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}
addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });

// ---------------- the purple line (Book 02) ----------------
// Your thread-line lettering. Every phrase is one unbroken line, so the line can really write it:
// it is drawn from beginning to end, every time it comes into view.
const SAYS = {
  male_associated_thread_line: 'male associated',
  taboos_connected_line: 'taboos surrounding menstruation, fertility, and the ritual',
  kente_question_connected_line: 'When we say that kente weaving is men’s work, what part of the work are we naming?',
  associated_with_spinning_thread_line: 'associated with spinning',
  who_works_in_kente_thread_line: 'Who actually works in Kente?',
  physical_demands_didnt_connected_line: 'The physical demands that were used to discourage women didn’t prevent men from entering the profession.',
};
// a band across the whole page. A long sentence is stacked line on line, as in the book, and the
// line turns at the edge and joins one end to the next. It is one thread, drawn from its beginning
// to its end. It is drawn on a canvas: every frame only adds the new bit of line, so it runs smoothly.
function lineBand(name) {
  const el = mod('line', `<canvas class="write--band" data-line="${name}" role="img" aria-label="${esc(SAYS[name])}"></canvas>`, { sizeS: '2x1' });
  el.dataset.rows = LINES[name].rows;
  return el;
}
// inside a normal text the words are circled instead, like in Book 01 but with the purple line
const TITLE_LOOPS = { kente: ['Kente Weaving'], bonwire: ['Women’s Work'] };
function storyTitle(story) {
  let t = esc(story.title);
  (TITLE_LOOPS[story.id] || []).forEach(w => { t = t.replace(w, `<span class="loop">${w}</span>`); });
  return t;
}
// the cover of Inverted: the line comes in from the right through the red square, goes up and writes the name
function coverScript(title) {
  if (!window.LINES?.inverted_cover) return;
  let svg = document.getElementById('cover-script');
  if (!svg) {
    grid.insertAdjacentHTML('beforeend', `<svg class="write write--cover" id="cover-script" viewBox="0 0 360 720" aria-hidden="true"><path d="${LINES.inverted_cover.d[0]}"/></svg>`);
    svg = document.getElementById('cover-script');
  }
  const w = title.offsetWidth;
  Object.assign(svg.style, { left: `${title.offsetLeft}px`, top: `${title.offsetTop}px`, width: `${w}px`, height: `${w * 2}px` });
}
// get the lines ready: fit every sentence to its band, from one edge of the page to the other
function fitWriting() {
  document.querySelectorAll('.write--band').forEach(cv => {
    const L = LINES[cv.dataset.line], W = cv.parentNode.clientWidth, H = cv.parentNode.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const k = Math.min((W - 64) / L.w, (H - 48) / L.h), ox = (W - L.w * k) / 2, oy = (H - L.h * k) / 2;
    const pts = [];
    for (let i = 0; i < L.pts.length; i += 2) pts.push([ox + L.pts[i] * k / 10, oy + L.pts[i + 1] * k / 10]);
    const run = (from, to) => { const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2)); return Array.from({ length: n }, (_, i) => [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]); };
    const edge = side => side === 'left' ? -6 : W + 6, a = pts[0], z = pts[pts.length - 1];
    cv.pts = [...run([edge(L.in), a[1]], a), ...pts, ...run(z, [edge(L.out), z[1]]), [edge(L.out), z[1]]];
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(g, { lineWidth: W < 700 ? 1.6 : 2.5, lineCap: 'round', lineJoin: 'round', strokeStyle: getComputedStyle(document.documentElement).getPropertyValue('--purple').trim() });
    cancelAnimationFrame(cv.frame); cv.at = 0; cv.busy = false;
  });
  // the cover
  document.querySelectorAll('svg.write').forEach(svg => {
    const m = svg.getScreenCTM(), p = svg.firstElementChild;
    if (!m || !m.a) return;
    p.style.strokeWidth = 2.5 / m.a;
    p.style.setProperty('--len', p.getTotalLength() + 1);
  });
}
function write(cv) {
  if (cv.busy || cv.at) return;
  cv.busy = true;
  const g = cv.getContext('2d'), P = cv.pts, last = P.length - 1;
  const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1800, Math.max(900, P.length * 0.25));   // the longest sentence: under two seconds
  let start;
  const frame = now => {
    start ??= now;
    const t = Math.min(1, (now - start) / time), to = Math.round((0.5 - Math.cos(Math.PI * t) / 2) * last);     // sets off gently, slows down at the end
    if (to > cv.at) {
      g.beginPath(); g.moveTo(...P[cv.at]);
      for (let i = cv.at + 1; i <= to; i++) g.lineTo(...P[i]);
      g.stroke();
      cv.at = to;
    }
    if (t < 1) cv.frame = requestAnimationFrame(frame); else cv.busy = false;
  };
  cv.frame = requestAnimationFrame(frame);
}
function unwrite(cv) {
  cancelAnimationFrame(cv.frame);
  cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  cv.at = 0; cv.busy = false;
}
let writeIO;
function observeWriting() {
  writeIO?.disconnect();
  writeIO = new IntersectionObserver(entries => entries.forEach(e => {
    const el = e.target, seen = e.intersectionRatio >= 0.3;
    if (el.tagName === 'CANVAS') { if (seen) write(el); else if (!e.isIntersecting) unwrite(el); }     // it writes again when it comes back
    else if (seen) el.classList.add('is-writing');
    else if (!e.isIntersecting) el.classList.remove('is-writing');
  }), { threshold: [0, 0.3] });
  document.querySelectorAll('svg.write, .write--band').forEach(el => writeIO.observe(el));
}

function chunk(text, limit = 80) {
  const sents = text.split(/(?<=[.!?”"])\s+(?=[A-Z“"‘(])/);
  const out = []; let cur = [];
  sents.forEach(s => {
    if (cur.length && (cur.join(' ') + ' ' + s).split(' ').length > limit) { out.push(cur.join(' ')); cur = [s]; }
    else cur.push(s);
  });
  if (cur.length) out.push(cur.join(' '));
  return out;
}

// ---------------- after layout ----------------

// mark squares on the outer edges of the grid (their dash would double up with the header / rail line)
// coloured lines, like cloth: each horizontal grid line one weft colour, each vertical one warp colour
const LINE_COLOURS = ['red', 'orange', 'purple'];
const weft = [], warp = [];
const lineColour = (arr, i) => {
  while (arr.length <= i) {
    const prev = arr[arr.length - 1];
    const o = LINE_COLOURS.filter(c => c !== prev);
    arr.push(o[Math.floor(Math.random() * o.length)]);
  }
  return arr[i];
};

// ---------------- placing the boxes on the grid ----------------
// Every box is a square: one square, four (2 x 2) or nine (3 x 3); the line bands run
// the full width. Boxes go in reading order, row by row; now and then a square is
// left empty, so the empty squares don't always fall in the same column.
const PACK_SEED = Math.floor(Math.random() * 1e9);
function seeded(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const STRUCTURE = '.mod--title, .mod--num, .mod--story, .mod--thread, .mod--join, .mod--print';
const shapeList = m => m.dataset.shapes.split(',').map(x => x.split('x').map(Number));

// one way of laying out the boxes on the full grid. The page is made of bands six
// squares tall, each split into a column three squares wide (two boxes of nine squares)
// and two columns two squares wide (three boxes of four squares each), side by side:
//
//    A A A B B C C        the slots are read like a page: left to right, then down,
//    A A A B B C C        so the text runs A, B, C, D, E, F, G, H without long jumps
//    A A A D D E E
//    F F F D D E E
//    F F F G G H H
//    F F F G G H H
//
// The wide column is on the left or the right, band by band. Boxes fill the slots in
// reading order. The 0 and its chapter number take two slots side by side; the
// Reddit question takes a nine-square slot, so no reply is ever above it.
function layout(all, cols, noise) {
  const rand = seeded(noise || 1);
  const BAND = 6;
  let at = new Map(), holes = [], merges = [], queue = all.filter(m => !m.dataset.filler);
  const can = (m, w) => shapeList(m).some(([sw, sh]) => sw === w && sh === w);
  const FLEX = '.mod--image, .mod--quote, .mod--aside, .mod--stat, .mod--split, .mod--comment';
  let top = 0, bandNo = 0, guard = 0, stuck = 0;

  // fill one band with the wide column on the left or on the right (on copies, so both can be tried)
  const runBand = wideLeft => {
    const q = [...queue], A = new Map(at), H = [], M = [...merges];
    const xs = cols >= 7 ? (wideLeft ? [0, 3, 5] : [4, 0, 2]) : (wideLeft ? [0, 3] : [2, 0]);
    // the slots of this band, in reading order
    const slots = [];
    slots.push({ r: 0, c: xs[0], w: 3 }, { r: 3, c: xs[0], w: 3 });
    xs.slice(1).forEach(x => [0, 2, 4].forEach(r => slots.push({ r, c: x, w: 2 })));
    slots.sort((p, o) => p.r - o.r || p.c - o.c);
    let lastRow = 0, i = 0;
    for (; i < slots.length && q.length; i++) {
      const sl = slots[i], head = q[0];
      if (sl.taken) continue;
      let pick = null;
      const pairNext = slots[i + 1];
      if (head.dataset.beside === undefined && q[1]?.dataset.beside) {
        // the 0: it needs this slot and the one right beside it, the same size
        const side = pairNext && pairNext.w === sl.w &&
          ((pairNext.r === sl.r && pairNext.c === sl.c + sl.w) || (pairNext.c === sl.c && pairNext.r === sl.r + sl.w));
        if (side) pick = head;
        else {
          const story = q.find(m => m.classList.contains('mod--story'));
          if (story && can(story, sl.w)) pick = story;          // the chapter title can go first
        }
      } else if (can(head, sl.w)) pick = head;
      if (!pick && !head.dataset.beside) {
        for (let k = 1; k < Math.min(q.length, 9) && !pick; k++) {
          const m = q[k];
          if (m.matches(STRUCTURE) || m.dataset.beside) break;
          if (m.matches(FLEX) && can(m, sl.w)) pick = m;
        }
      }
      if (!pick && head.dataset.beside) pick = head;                // the chapter number, beside its 0
      if (!pick && stuck > 1) pick = head;                           // never get stuck: it takes this slot
      if (!pick) { H.push({ r: top + sl.r, c: sl.c, w: sl.w, h: sl.w }); lastRow = Math.max(lastRow, sl.r + sl.w); continue; }
      A.set(pick, [top + sl.r, sl.c, sl.w, sl.w]);
      q.splice(q.indexOf(pick), 1);
      // a text box of nine squares holds the next passage too, so it is as full as a box of four
      if (sl.w === 3 && pick === head && pick.classList.contains('mod--text') && q[0]?.classList.contains('mod--text') &&
          q[0].dataset.section === pick.dataset.section) {
        M.push([pick, q.shift()]);
      }
      lastRow = Math.max(lastRow, sl.r + sl.w);
      // the cover sits right under the name (the next slot in the same column)
      if (q[0]?.dataset.under) {
        const below = slots.findIndex((o, j) => j > i && o.c === sl.c && o.r === sl.r + sl.w && o.w === sl.w);
        if (below > -1) { const u = q.shift(); A.set(u, [top + slots[below].r, sl.c, sl.w, sl.w]); slots[below].taken = true; }
      }
    }
    // the last band: slots left next to the last boxes become squares that take you on
    if (!q.length) {
      for (let j = i; j < slots.length; j++) {
        const o = slots[j];
        if (o.taken || o.r >= lastRow) continue;
        H.push({ r: top + o.r, c: o.c, w: o.w, h: o.w, tail: true });
        lastRow = Math.max(lastRow, o.r + o.w);
      }
    }
    return { q, A, H, M, height: q.length ? BAND : lastRow };
  };

  while (queue.length && guard++ < 400) {
    const before = queue.length;
    const planned = noise ? rand() < 0.5 : bandNo % 2 === 0;
    // try the planned side first; if it leaves a gap, see if the other side fills better
    let B = runBand(planned);
    const gaps = X => X.H.filter(h => !h.tail).reduce((n, h) => n + h.w * h.h, 0);
    if (gaps(B)) { const B2 = runBand(!planned); if (gaps(B2) < gaps(B)) B = B2; }
    queue = B.q; at = B.A; merges = B.M; holes.push(...B.H);
    top += B.height;
    stuck = queue.length === before ? stuck + 1 : 0;
    bandNo++;
  }
  return { at, holes, merges, rows: top };
}

// ---------------- vertical text ----------------
// THE RULE: in each chapter, the first text that says "feminine" (or feminized, femininity) is
// turned on its side: the moment the label is assigned. (The same for the Reddit replies.) Give it your attention (hover, or tap on a phone)
// and it straightens up. The pull quotes and the side note stand too, as in the book.
// Everything in the square sits in one layer that turns as a whole: the box is a square,
// so the text fits just as well both ways.
const CAN_TURN = '.mod--quote.turn, .mod--aside, .mod--text:not(.mod--note), .mod--comment:not(.mine)';
// Book 02 is Inverted, so its rule is too: there the word is "masculine"
const TURN_WORD = THIS_BOOK === 'inverted' ? /masculin/i : /feminin|feminiz/i;
function unturn() {
  grid.querySelectorAll('.turner').forEach(t => t.replaceWith(...t.childNodes));
  grid.querySelectorAll('.is-turned').forEach(m => m.classList.remove('is-turned', 'is-flat', 'is-down', 'is-low'));
}
function turnTexts() {
  const boxes = [...grid.querySelectorAll('.mod:not([hidden])')].filter(m => m.matches(CAN_TURN));
  const at = m => ({ x: m.offsetLeft, y: m.offsetTop, w: m.offsetWidth, h: m.offsetHeight });
  const always = m => m.matches('.mod--quote.turn, .mod--aside');       // the pull quotes and side notes always stand
  const order = [...boxes.filter(always), ...boxes.filter(m => !always(m))];      // in reading order
  // Book 02: the passage that follows a long written sentence stands up too
  const texts = boxes.filter(m => m.matches('.mod--text'));
  const afterLine = new Set([...grid.querySelectorAll('.mod--line')].filter(l => l.dataset.rows > 1).map(l =>
    texts.filter(m => m.offsetTop >= l.offsetTop + l.offsetHeight - 4).sort((p, o) => p.offsetTop - o.offsetTop || p.offsetLeft - o.offsetLeft)[0]));
  const said = new Set();                                                // the chapters that have already said it
  let a = 0, b = 0;
  // up: reads upwards, on the left.  down: reads downwards, on the right.
  // low: the text sits at the other end of the square, so it changes side
  const WAYS = ['up', 'down', 'up low', 'down', 'up', 'down low', 'down'];
  order.forEach(m => {
    const p = at(m);
    if (Math.abs(p.w - p.h) > 3) return;                                // only true squares
    if (!always(m) && !afterLine.has(m)) {                               // the rule
      const chapter = m.dataset.section || 'reddit';
      if (said.has(chapter) || !TURN_WORD.test(m.textContent)) return;
      said.add(chapter);
    }
    const layer = document.createElement('div');
    layer.className = 'turner';
    layer.append(...[...m.childNodes].filter(n => !(n.classList && n.matches('.frame, .cells'))));
    m.prepend(layer);
    m.classList.add('is-turned');
    // not all the same way: some read upwards and some downwards, some on the left and some on the right
    const way = WAYS[(always(m) ? a++ : b++) % WAYS.length];
    m.classList.toggle('is-down', way.includes('down'));
    m.classList.toggle('is-low', way.includes('low'));
  });
}

function pack() { unturn(); placeBoxes(); turnTexts(); }

// ---------------- TRIAL: the same squares as the landing page ----------------
// Only two sizes: one square, and four squares (exactly twice as wide and twice as high).
// The seven columns are three columns of four-square boxes and one column of single squares.
// One of the three starts a row later than the others, so the boxes step like a weave,
// and the single squares that are left over stay empty, like on the landing page:
//
//    A A . . C C .        A, B, C  boxes of four squares
//    A A B B C C .        .        single squares (empty, or a short reply)
//    D D B B F F .
//    D D E E F F .
//    G G E E H H .
//    G G . . H H .
//
// try a lot of arrangements and keep the best one: no text boxed in by images, no big clump of images
function bestLanding(all, cols, put) {
  const overlap = (a, n, b, m) => Math.min(a + n, b + m) - Math.max(a, b) > 0;
  const touch = ([r, c, w, h], [R, C, W, H]) => ((c + w === C || C + W === c) && overlap(r, h, R, H)) || ((r + h === R || R + H === r) && overlap(c, w, C, W));
  let best;
  for (let k = 0; k < 120; k++) {
    const at = new Map();
    likeLanding(all, cols, (m, p) => at.set(m, p), PACK_SEED + k * 7919);
    const images = [], texts = [];
    at.forEach((p, m) => { if (m.matches('.mod--image')) images.push(p); else if (m.matches('.mod--text, .mod--aside')) texts.push(p); });
    let score = 0;
    images.forEach((a, i) => images.slice(i + 1).forEach(b => { if (touch(a, b)) score += 1; }));
    texts.forEach(t => { const n = images.filter(i => touch(i, t)).length; score += [0, 0, 2, 12, 20][Math.min(4, n)]; });
    if (!best || score < best.score) best = { score, at };
  }
  // never a whole row of nothing but small squares: a row with no boxes in it is taken out
  const used = new Set();
  best.at.forEach(([r, , , h]) => { for (let i = 0; i < h; i++) used.add(r + i); });
  best.at.forEach(([r, c, w, h], m) => {
    let gone = 0;
    for (let i = 0; i < r; i++) if (!used.has(i)) gone++;
    put(m, [r - gone, c, w, h]);
  });
}
function likeLanding(all, cols, put, seed) {
  const rand = seeded(seed);
  const words = m => (m.querySelector('p')?.textContent || '').split(/\s+/).length;
  const isSmall = m => m.matches('.mod--comment') && words(m) <= 12;
  const pairs = Math.floor(cols / 2);
  const queue = all.filter(m => !m.dataset.filler);
  const fillers = all.filter(m => m.dataset.filler && !m.querySelector('a').getAttribute('href').startsWith('#ch'));

  // the parts of the book: the opening, each chapter, the Reddit conversation
  const parts = [[]];
  let lastNum = false;
  queue.forEach(m => {
    const num = m.matches('.mod--num');
    if ((num && !lastNum) || m.matches('.mod--thread')) parts.push([]);
    lastNum = num;
    parts[parts.length - 1].push(m);
  });

  let top = 0, lastStep = -1, lastSingle = -1;
  const shuffled = n => { const o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  // which column of boxes steps down, and where the column of single squares goes
  const columns = (step, opener) => {
    let single;
    do { single = opener ? pairs - (rand() < 0.5 ? 1 : 0) : Math.floor(rand() * (pairs + 1)); } while (cols % 2 && !opener && single === lastSingle);
    lastSingle = single;
    let x = 0;
    const out = [];
    for (let k = 0; k <= pairs; k++) {
      if (k === single && cols % 2) x += 1;
      if (k < pairs) { out.push({ x, step: k === step }); x += 2; }
    }
    return out;
  };

  const section = (bigs, smalls, rows, step, opener) => {
    const cells = new Set(), slots = [];
    columns(step, opener).forEach(col => {
      for (let r = col.step ? 1 : 0; r + 2 <= rows; r += 2) slots.push({ r, c: col.x });
    });
    slots.sort((p, o) => Math.floor(p.r / 2) - Math.floor(o.r / 2) || p.c - o.c);
    const rowsOf = [];
    slots.forEach(sl => { const k = Math.floor(sl.r / 2); (rowsOf[k] ||= []).push(sl); });
    rowsOf.forEach(row => {
      // the boxes come in the order of the book, row by row; inside a row an image may change sides with a text
      let boxes = bigs.splice(0, row.length);
      const image = m => m.matches('.mod--image');
      if (boxes.some(image) && boxes.every(m => image(m) || m.matches('.mod--text, .mod--aside, .mod--quote, .mod--stat, .mod--split'))) {
        const texts = boxes.filter(m => !image(m)), images = boxes.filter(image);
        boxes = boxes.map(m => [image(m), rand()]).sort((p, o) => p[1] - o[1]).map(([im]) => im ? images.shift() : texts.shift());
      }
      boxes.forEach((m, n) => {
        const sl = row[n];
        put(m, [top + sl.r, sl.c, 2, 2]); m.dataset.unit = 2;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cells.add(`${sl.r + i},${sl.c + j}`);
      });
    });
    // single squares: a short reply goes in one of them, here and there
    const free = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!cells.has(`${r},${c}`)) free.push([r, c]);
    const pick = shuffled(free.length).slice(0, smalls.length).sort((p, o) => p - o);
    pick.forEach(i => { const m = smalls.shift(); put(m, [top + free[i][0], free[i][1], 1, 1]); m.dataset.unit = 1; });
    top += rows;
  };
  const room = rows => (pairs - 1) * rows / 2 + (rows / 2 - 1);      // how many boxes a stepped section holds
  // the sections that hold n boxes with as few empty squares as possible: straight rows are the fullest,
  // a stepped section takes up the odd ones
  const PIECES = [{ n: pairs, rows: 2 }, { n: room(4), rows: 4, step: true }, { n: room(6), rows: 6, step: true }];
  const plans = [{ cost: 0, list: [] }];
  const plan = n => {
    if (plans[n]) return plans[n];
    let best = n < pairs ? { cost: 2 * cols - 4 * n, list: [{ n, rows: 2 }] } : null;       // a row that isn't full
    PIECES.forEach(p => {
      if (p.n > n) return;
      const rest = plan(n - p.n), cost = rest.cost + p.rows * cols - 4 * p.n - (p.step ? 2 : 0);
      if (!best || cost < best.cost) best = { cost, list: [p, ...rest.list] };
    });
    return plans[n] = best;
  };
  // Book 01: as many stepped sections as possible
  const woven = n => {
    const list = [];
    while (n > 0) {
      const p = n >= room(6) ? PIECES[2] : n >= room(4) ? PIECES[1] : { n: Math.min(n, pairs), rows: 2 };
      list.push(p); n -= p.n;
    }
    return list;
  };
  // the written lines run across the whole page, between the boxes
  const band = m => { const h = +m.dataset.rows || 1; put(m, [top, 0, cols, h]); top += h; };

  // ---- a chapter of Book 02, with its images in groups like in the book: four images make one block of four,
  // two or three are stacked on top of each other, with the texts beside them
  //
  //    I I I I . T T        I I . T T T T
  //    I I I I . T T        I I . T T T T
  //    I I I I . T T        I I . T T T T
  //    I I I I . T T        I I . T T T T
  //
  const chapter = list => {
    // the texts (and single images) in order; the groups and the written lines, each with its place between them
    const boxes = [], groups = [], lines = [];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.matches('.mod--line')) { lines.push({ m, at: boxes.length }); continue; }
      if (!m.matches('.mod--image')) { boxes.push(m); continue; }
      const g = [m];
      while (list[i + 1]?.matches('.mod--image') && g.length < 4) g.push(list[++i]);
      if (g.length === 1) boxes.push(m);
      else groups.push({ images: g, at: boxes.length, four: g.length === 4, texts: g.length === 4 ? 2 * (pairs - 2) : g.length * (pairs - 1) });
    }
    const parts = [];                                               // the sections, in order
    let i = 0;
    groups.forEach(g => {
      while (g.at - i >= pairs) { parts.push({ n: pairs, rows: 2 }); i += pairs; }
      const n = Math.min(g.texts, boxes.length - i);
      parts.push({ n, g }); i += n;
    });
    // the rest of the chapter: sections that leave little white and end where a written line should come
    const stopsAt = list => { let sum = 0; return list.map(p => sum += p.n); };
    const misses = list => { const stops = [0, ...stopsAt(list)]; return lines.reduce((sum, l) => sum + Math.min(...stops.map(x => Math.abs(x - l.at))), 0); };
    let best = null;
    const search = (left, tail, cost) => {
      if (best && cost >= best.cost) return;
      if (!left) { const c = cost + misses([...parts, ...tail]) * 2; if (!best || c < best.cost) best = { cost: c, tail }; return; }
      PIECES.forEach(p => { if (p.n <= left) search(left - p.n, [...tail, p], cost + p.rows * cols - 4 * p.n - 2 * (p.rows / 2) + (p.step ? 0 : rand() * .5)); });
      if (left < pairs) search(0, [...tail, { n: left, rows: 2 }], cost + 2 * cols - 4 * left);
    };
    search(boxes.length - i, [], 0);
    const all = [...parts, ...(best ? best.tail : [])], stops = [0, ...stopsAt(all)];
    // each written line goes to the nearest end of a section (if two are as near, the later one)
    lines.forEach(l => { l.after = stops.reduce((b, x, k) => Math.abs(x - l.at) <= Math.abs(stops[b] - l.at) ? k : b, 0); });
    const write = k => lines.filter(l => l.after === k).forEach(l => band(l.m));

    let side = Math.floor(rand() * 3);
    write(0);
    all.forEach((p, k) => {
      const texts = boxes.splice(0, p.n);
      if (p.g) pictureSection(p.g, texts, side++);
      else {
        let step = -1;
        if (p.step) { do { step = Math.floor(rand() * pairs); } while (step === lastStep && pairs > 1); lastStep = step; }
        section(texts, [], p.rows, step, false);
      }
      write(k + 1);
    });
  };
  const pictureSection = (g, texts, side) => {
    const rows = g.four ? 4 : g.images.length * 2;
    const place = (m, r, c) => { put(m, [top + r, c, 2, 2]); m.dataset.unit = 2; };
    if (g.four) {
      // four images, two on top of two, on the left or the right; the column of single squares next to them
      const left = side % 2 === 0, x0 = left ? 0 : cols - 4;
      g.images.forEach((m, k) => place(m, Math.floor(k / 2) * 2, x0 + (k % 2) * 2));
      const c = left ? cols - 2 : 0;
      texts.forEach((m, k) => place(m, k * 2, c));
      lastSingle = -1;
    } else {
      // stacked: one column of images, on the left, on the right or in between
      const xs = columns(-1, false).map(col => col.x), at = [0, xs.length - 1, Math.floor(xs.length / 2)][side % 3];
      g.images.forEach((m, k) => place(m, k * 2, xs[at]));
      const rest = xs.filter((_, k) => k !== at);
      texts.forEach((m, k) => place(m, Math.floor(k / rest.length) * 2, rest[k % rest.length]));
    }
    top += rows;
  };

  parts.forEach((part, n) => {
    const smalls = part.filter(isSmall);
    // the boxes up to the first written line, then line by line
    const runs = [[]], lines = [];
    part.filter(m => !isSmall(m)).forEach(m => { if (m.matches('.mod--line')) { lines.push(m); runs.push([]); } else runs[runs.length - 1].push(m); });
    const bigs = runs[0];
    const last = n === parts.length - 1;
    if (n === 0) {
      // the opening: the cover sits right under the name
      const u = bigs.findIndex(m => m.dataset.under);
      if (u > -1) bigs.splice(pairs, 0, bigs.splice(u, 1)[0]);
      section(bigs, [], Math.ceil(bigs.length / pairs) * 2, -1, true);
      return;
    }
    // the first rows of a part are straight. The Reddit question has them to itself: every reply goes below
    const opener = bigs[0].matches('.mod--thread') ? [bigs.shift()] : bigs.splice(0, pairs);
    const rest = part.slice(part.indexOf(opener[opener.length - 1]) + 1);      // (section empties the list, so this comes first)
    section(opener, [], 2, -1, true);

    if (THIS_BOOK === 'inverted' && !last) { chapter(rest); return; }

    // the written lines may move one or two boxes up or down, so that the rows before and after them are full
    const counts = runs.map(r => r.length), boxes = runs.flat(), total = boxes.length;
    let ends = counts.slice(0, -1).map((_, k) => counts.slice(0, k + 1).reduce((x, y) => x + y, 0)), bestCost = Infinity, bestEnds = ends;
    const tryEnds = (k, list, moved) => {
      if (k === ends.length) {
        const stops = [...list, total], cost = stops.reduce((sum, e, i) => sum + plan(e - (i ? stops[i - 1] : 0)).cost, 0) + moved * 1.5;
        if (cost < bestCost) { bestCost = cost; bestEnds = list; }
        return;
      }
      for (let d = -2; d <= 2; d++) { const e = ends[k] + d; if (e >= (list[k - 1] ?? 0) && e <= total) tryEnds(k + 1, [...list, e], moved + Math.abs(d)); }
    };
    if (ends.length) tryEnds(0, [], 0);

    const fill = (bigs, smalls) => {
      const list = THIS_BOOK === 'assigned' ? woven(bigs.length) : [...plan(bigs.length).list], odd = list.filter(p => p.n < pairs), full = list.filter(p => p.n >= pairs);
      const order = THIS_BOOK === 'assigned' ? list : [...shuffled(full.length).map(i => full[i]), ...odd];
      order.forEach((p, i) => {
        let step = -1;
        if (p.step) { do { step = Math.floor(rand() * pairs); } while (step === lastStep && pairs > 1); lastStep = step; }
        const share = i < order.length - 1 ? Math.ceil(smalls.length / 2) : smalls.length;
        // the squares that take you on (back to the beginning, the other book…) only close the page
        section(bigs, [...smalls.splice(0, share), ...(last && i === order.length - 1 ? fillers : [])], p.rows, step, false);
      });
    };
    let from = 0;
    [...(lines.length ? bestEnds : []), total].forEach((to, k) => {
      fill(boxes.slice(from, to), k ? [] : smalls);
      from = to;
      if (lines[k]) band(lines[k]);
    });
  });
}
function placeBoxes() {
  const cols = parseInt(getComputedStyle(grid).getPropertyValue('--cols')) || 4;
  const gw = grid.getBoundingClientRect().width;
  grid.style.setProperty('--tile', `${gw / cols}px`);
  document.documentElement.style.setProperty('--fs', getComputedStyle(grid).getPropertyValue('--fs'));   // the navigation square uses the body size too
  grid.querySelectorAll('.mod--empty').forEach(e => e.remove());
  const all = [...grid.querySelectorAll('.mod')];
  all.forEach(m => {
    if (m.dataset.filler) m.hidden = true;
    if (m.classList.contains('mod--text')) {
      if (m.dataset.orig === undefined) m.dataset.orig = m.innerHTML; else m.innerHTML = m.dataset.orig;
      m.hidden = false;
    }
  });
  const put = (m, [r, c, w, h]) => { m.hidden = false; m.style.gridArea = `${r + 1} / ${c + 1} / span ${h} / span ${w}`; };

  // small screens: every box in its small size, one after the other
  if (cols < 5) {
    const occ = [];
    const isFree = (r, c, w, h) => { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if (c + j >= cols || occ[r + i]?.[c + j]) return false; return true; };
    let cr = 0, cc = 0;
    all.filter(m => !m.dataset.filler).forEach(m => {
      let [w, h] = m.dataset.sizeS.split('x').map(Number);
      if (cols === 1) { h = h > w ? 2 : 1; w = 1; }
      w = Math.min(w, cols);
      let r = cr, c = cc;
      while (!isFree(r, c, w, h)) { c++; if (c >= cols) { r++; c = 0; } }
      for (let i = 0; i < h; i++) { occ[r + i] ||= Array(cols).fill(false); for (let j = 0; j < w; j++) occ[r + i][c + j] = true; }
      put(m, [r, c, w, h]); cr = r; cc = c + w;
    });
    return;
  }

  if (window.SQUARES === 'landing') { bestLanding(all, cols, put); return; }

  // the Reddit question always comes first: everything before it ends above it, it has its
  // own rows, and all the replies start underneath
  const qi = all.findIndex(m => m.matches('.mod--thread'));
  const question = all[qi];
  // try a few layouts and keep the one with the fewest gaps
  const area = L => L.holes.reduce((n, h) => n + h.w * h.h, 0);
  const bestOf = boxes => {
    let best = layout(boxes, cols, 0);
    for (let t = 1; t < 40 && best.holes.length; t++) {
      const L = layout(boxes, cols, PACK_SEED + t * 7919);
      if (area(L) < area(best)) best = L;
    }
    return best;
  };
  const above = bestOf(all.slice(0, qi)), below = bestOf(all.slice(qi + 1));
  const Q = 3, start = above.rows + Q;
  put(question, [above.rows, 0, Q, Q]);
  const best = { at: new Map(above.at), merges: [...above.merges, ...below.merges], holes: below.holes.map(h => ({ ...h, r: h.r + start })) };
  below.at.forEach(([r, ...rest], m) => best.at.set(m, [r + start, ...rest]));
  best.at.forEach((p, m) => put(m, p));
  // join the passages that share a nine-square box: one label, the text one after the other
  best.merges.forEach(([a, b]) => {
    b.hidden = true;
    a.append(...[...b.querySelectorAll(':scope > p')].map(p => p.cloneNode(true)));
    const na = a.querySelector('.label span:last-child'), nb = b.querySelector('.label span:last-child');
    if (na && nb) na.textContent = `${na.textContent.split(' | ')[0]}–${nb.textContent}`;
  });

  // a gap gets a square that takes you somewhere. At the end of the page: back to the
  // beginning, the landing page, joining in; in the middle: the chapters
  const ends = [...grid.querySelectorAll('.mod--end')];
  const isBack = m => m.querySelector('a').getAttribute('href') === '#top';
  const tailFirst = [...best.holes].sort((a, b) => (b.tail ? 1 : 0) - (a.tail ? 1 : 0));
  const pool = ends;
  tailFirst.forEach(h => {
    const isCh = m => m.querySelector('a').getAttribute('href').startsWith('#ch');
    const m0 = h.tail ? (pool.find(m => !isCh(m)) || pool[0]) : (pool.find(isCh) || pool.find(m => !isBack(m)));
    if (m0) { pool.splice(pool.indexOf(m0), 1); pool.unshift(m0); }
    const m = pool.shift();
    if (!m) return;
    const shapes = shapeList(m);
    if (shapes.some(([w, hh]) => w === h.w && hh === h.h)) put(m, [h.r, h.c, h.w, h.h]);
    else if (h.w === 1) put(m, [h.r, h.c, 1, 1]);
    else pool.unshift(m);
  });
}

// ---------------- UNSEEN: the empty squares ----------------
// The series is Assigned, Inverted and Unseen. The small squares are the unseen part: each one
// holds the name of a woman who wove. The names run in any direction; hover over one and it
// turns horizontal and inverts, so you can read it.
// (The women who appear in the book itself are always on the page.)
const IN_THIS_BOOK = {
  assigned: ['Anni Albers', 'Gunta Stölzl', 'Hedwig Jungnik', 'Helene Börner', 'Gertrud Arndt', 'Lore Leudesdorff'],
  inverted: ['Ama Akomaa', 'Christiana', 'Hegar', 'Lydia', 'Adutwumaa', 'Akos'],      // the women of Bonwire in the study
}[THIS_BOOK];
const WEAVERS = [
  'Anni Albers', 'Gunta Stölzl', 'Hedwig Jungnik', 'Helene Börner', 'Gertrud Arndt', 'Lore Leudesdorff',
  'Otti Berger', 'Benita Koch-Otte', 'Margaretha Reichardt', 'Ruth Hollós-Consemüller', 'Lena Meyer-Bergner', 'Kitty van der Mijll Dekker', 'Ida Kerkovius', 'Dörte Helm', 'Marli Ehrman', 'Margaret Leischner', 'Lisbeth Oestreicher', 'Gertrud Preiswerk', 'Else Mögelin', 'Friedl Dicker-Brandeis', 'Michiko Yamawaki', 'Trude Guermonprez', 'Bella Ullmann-Broner', 'Agnes Roghé',
  'Hannah Ryggen', 'Frida Hansen', 'Synnøve Anker Aurdal', 'Else Marie Jakobsen', 'Brit Fuglevaag', 'Märta Måås-Fjetterström', 'Barbro Nilsson', 'Maja Andersson Wirde', 'Kaisa Melanton', 'Maria Elisabet Öberg', 'Elsa Gullberg', 'Karin Larsson', 'Edna Martin', 'Marianne Richter', 'Ann-Mari Forsberg', 'Alice Lund', 'Ingrid Dessau', 'Viola Gråsten', 'Helena Hernmarck', 'Elisabet Hasselberg Olsson', 'Loja Saarinen', 'Dora Jung', 'Eva Brummer', 'Uhra Simberg-Ehrström', 'Kirsti Ilvessalo', 'Ritva Puotila', 'Gerda Henning', 'Lis Ahlmann', 'Vibeke Klint', 'Franka Rasmussen', 'Kim Naver', 'Júlíana Sveinsdóttir', 'Ásgerður Búadóttir',
  'Magdalena Abakanowicz', 'Jolanta Owidzka', 'Zofia Butrymowicz', 'Krystyna Wojtyna-Drouet', 'Janina Tworek-Pierzgalska', 'Maria Łaszkiewicz', 'Barbara Levittoux-Świderska', 'Ada Kierzkowska', 'Eleonora Plutyńska', 'Jagoda Buić', 'Ritzi Jacobi', 'Noémi Ferenczy', 'Elsi Giauque', 'Françoise Grossen', 'Moïk Schiele', 'Silvia Heyden', 'Sophie Taeuber-Arp', 'Marianne Straub', 'Johanna Schütz-Wolff', 'Alen Müller-Hellwig', 'Sofie Dawo', 'Sonia Delaunay', 'Hélène Henry', 'Simone Prouvé', 'Paola Besana', 'Renata Bonfanti', 'Maria Lai', 'Anita Pittoni', 'Teresa Lanceta', 'Aurèlia Muñoz', 'Desirée Scholten', 'Ria van Eyk', 'Wilhelmina Fruytier', 'Loes van der Horst',
  'Ethel Mairet', 'Elizabeth Peacock', 'Theo Moorman', 'Ann Sutton', 'Alice Hindson', 'Maureen Hodge', 'Sue Lawty', 'Ptolemy Mann', 'Margo Selby', 'Rezia Wahid', 'Joan Baxter', 'Jilly Edwards', 'Eleanor Pritchard',
  'Lenore Tawney', 'Sheila Hicks', 'Claire Zeisler', 'Mariette Rousseau-Vermette', 'Charlotte Lindgren', 'Helen Frances Gregor', 'Sherri Smith', 'Lillian Elliott', 'Anne Wilson', 'Madeleine Colaço', 'Kay Sekimachi', 'Dorothy Liebes', 'Mary Meigs Atwater', 'Maria Kipp', 'Lucy Morgan', 'Cynthia Schira', 'Lia Cook', 'Adela Akers', 'Alice Kagawa Parrott', 'Susan Martin Maffei', 'Consuelo Jiménez Underwood', 'Erin M. Riley', 'Tanya Aguiñiga', 'Christy Matson', 'Olga de Amaral', 'Marlene Hoffmann', 'Cecilia Vicuña', 'Nilda Callañaupa Alvarez', 'Gracia Cutuli', 'Claudia Alarcón', 'Melissa Cody', 'Marilou Schultz', 'D.Y. Begay', 'Daisy Taugelchee', 'Clara Sherman', 'Barbara Teller Ornelas', 'Lynda Teller Pete', 'Jennie Thlunaut', 'Clarissa Rizal', 'Lily Hope', 'Elsie Allen', 'Mabel McKay', 'Dat So La Lee', 'Mary Jackson', 'Debra Sparrow',
  'Fukumi Shimura', 'Reiko Sudo', 'Inoue Den', 'Machiko Agano', 'Naomi Kobayashi', 'Chiyoko Tanaka', 'Monika Correa', 'Nelly Sethna', 'Safia Farhat', 'Allina Ndebele', 'Marguerite Stephens', 'Rangimārie Hetet', 'Diggeress Te Kanawa', 'Erenora Puketapu-Hetet', 'Yvonne Koolmatrie', 'Ilse von Randow', 'Zena Abbott', 'Liz Williamson', 'Mona Hessing', 'Kay Lawrence', 'Cresside Collette',
];
const shuffle = (list, rand) => { const o = [...list]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

function unseen() {
  if (!window.UNSEEN_NAMES) return;
  const squares = [...grid.querySelectorAll('.mod--empty')];
  const rand = seeded(PACK_SEED + 5);                     // the same names again when the window is resized
  const pool = [...IN_THIS_BOOK, ...shuffle(WEAVERS.filter(n => !IN_THIS_BOOK.includes(n)), rand)];
  const names = shuffle(squares.map((_, i) => pool[i % pool.length]), rand);
  const ink = ['red', 'purple', 'orange'];
  let turn = 0, colour = 0;
  squares.forEach((el, i) => {
    turn = (turn + 1 + Math.floor(rand() * 3)) % 4;        // never the same direction twice in a row
    colour = (colour + 1 + Math.floor(rand() * 2)) % 3;    // nor the same colour
    el.classList.add('mod--unseen');
    el.style.setProperty('--rot', `${[-90, 90, 180, 0][turn]}deg`);
    el.style.setProperty('--fill', `var(--${ink[colour]})`);
    el.style.setProperty('--on', ink[colour] === 'orange' ? 'var(--purple)' : '#fff');
    el.innerHTML = `<div class="name-of">${names[i]}</div>`;
  });
}

function markEdges() {
  const cols = parseInt(getComputedStyle(grid).getPropertyValue('--cols')) || 4;
  const cell = grid.clientWidth / cols;
  // empty squares fill any gap in the grid, so every box has all its lines
  grid.querySelectorAll('.mod--empty').forEach(e => e.remove());
  const at = m => ({ r: Math.round(m.offsetTop / cell), c: Math.round(m.offsetLeft / cell),
    h: Math.max(1, Math.round(m.offsetHeight / cell)), w: Math.max(1, Math.round(m.offsetWidth / cell)) });
  const occ = new Set();
  let rows = 0;
  [...grid.querySelectorAll('.mod:not([hidden])')].forEach(m => {
    const p = at(m);
    for (let i = 0; i < p.h; i++) for (let j = 0; j < p.w; j++) occ.add(`${p.r + i},${p.c + j}`);
    rows = Math.max(rows, p.r + p.h);
  });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (occ.has(`${r},${c}`)) continue;
    const e = document.createElement('div');
    e.className = 'mod mod--empty';
    e.style.gridArea = `${r + 1} / ${c + 1} / span 1 / span 1`;
    grid.appendChild(e);
    if (lineIO) { io.observe(e); lineIO.observe(e); }
  }
  grid.querySelectorAll('.mod--line').forEach(m => {
    let cells = m.querySelector(':scope > .cells');
    if (!cells) { cells = document.createElement('div'); cells.className = 'cells'; m.prepend(cells); }
    const p = at(m);
    cells.innerHTML = Array.from({ length: cols - 1 }, (_, k) =>
      `<i style="left:calc(${(k + 1) / cols} * 100%);background:var(--${lineColour(warp, k + 1)})"></i>`).join('') +
      Array.from({ length: p.h - 1 }, (_, k) => `<i class="h" style="top:calc(${(k + 1) / p.h} * 100%);background:var(--${lineColour(weft, p.r + k + 1)})"></i>`).join('');
  });
  grid.querySelectorAll('.mod:not([hidden])').forEach(m => {
    const p = at(m);

    m.style.setProperty('--top', `var(--${lineColour(weft, p.r)})`);
    m.style.setProperty('--left', `var(--${lineColour(warp, p.c)})`);
    // the last column gets a line on the right, the last row a line along the bottom
    const right = p.c + p.w >= cols, bottom = p.r + p.h >= rows;
    let frame = m.querySelector(':scope > .frame');
    if ((right || bottom) && !frame) { frame = document.createElement('i'); frame.className = 'frame'; m.appendChild(frame); }
    if (frame) {
      frame.style.borderRight = right ? `var(--rule) solid var(--${lineColour(warp, cols)})` : '0';
      frame.style.borderBottom = bottom ? `var(--rule) solid var(--${lineColour(weft, rows)})` : '0';
    }
  });
  unseen();
}

function afterBuild() {
  pack();
  markEdges();
  fitText();
  drawRings();
  drawCoverLine();
  fitWriting();
  observe();
  observeWriting();
  navSize();
  navUpdate();
  window.scrollTo(0, 0);
  const target = location.hash.match(/^#(ch\d|thread-\w+|join|sec-note)/);
  if (target) requestAnimationFrame(() => {
    const mine = [...document.querySelectorAll('.mod--comment.mine')].pop();
    (target[1] === 'join' && mine ? mine : document.getElementById(target[1]))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  // on a touch screen there is no hover: tap a turned text to read it flat
  if (matchMedia('(hover: none)').matches) {
    grid.addEventListener('click', e => e.target.closest('.is-turned')?.classList.toggle('is-flat'));
  }
}

// shrink the type in any square where the text doesn't quite fit
function fitText() {
  roomForRings();
  document.body.classList.add('measuring');           // measure without the reveal animation offsets
  document.querySelectorAll('.mod--text p, .mod--text ol, .mod--comment p, .mod--quote blockquote, .mod--aside p, .mod--thread .q, .mod--title h1, .mod--title .q, .mod--story h2, .mod--stat p, .mod--split p, .mod--colophon p:first-child').forEach(p => {
    const box = p.closest('.mod');
    let size = parseFloat(getComputedStyle(p).fontSize);
    let guard = 0;
    const layer = p.closest('.turner');
    const tooMuch = () => layer ? layer.scrollHeight > layer.clientHeight + 1 : box.scrollHeight > box.clientHeight + 1;
    while (tooMuch() && size > 8 && guard++ < 40) {
      size -= 0.4; p.style.fontSize = size + 'px';
    }
  });
  document.body.classList.remove('measuring');
}

// the orange line, used as in the book: it circles a word, drawing itself when the
// square scrolls into view. One line, always the same weight.
// The circle is measured from the letters themselves, so it only goes around its own words: it never
// touches a letter or a comma next to them, or the lines above and below.
const pen = document.createElement('canvas').getContext('2d');
function inkOf(text, span) {
  const c = getComputedStyle(span), f = parseFloat(c.fontSize);
  pen.font = `${c.fontStyle} ${c.fontWeight} 200px ${c.fontFamily}`;            // measured large, so it is exact
  const m = pen.measureText(text), k = f / 200;
  return { width: m.width * k, left: m.actualBoundingBoxLeft * k, right: m.actualBoundingBoxRight * k, up: m.actualBoundingBoxAscent * k, down: m.actualBoundingBoxDescent * k };
}
const RING = { x: 0.38, y: 0.15, clear: 0.2 };     // the space inside the circle (left/right, above/below) and outside it, in ems
const ringLine = f => f < 18 ? 2 : 2.5;
// first make room on both sides of every circled word
function roomForRings() {
  document.querySelectorAll('.mod .loop').forEach(span => {
    const f = parseFloat(getComputedStyle(span).fontSize), m = inkOf(span.textContent, span);
    const beside = next => {
      let n = span;
      while (n && !(next ? n.nextSibling : n.previousSibling) && n.parentNode.matches('.nw')) n = n.parentNode;      // the word and its comma are kept together
      n = next ? n.nextSibling : n.previousSibling;
      const t = n ? n.textContent : ' ';
      return next ? t[0] : t[t.length - 1];
    };
    const need = over => over / f + RING.x + ringLine(f) / f / 2 + RING.clear;
    const left = need(m.left), right = need(m.right - m.width);
    const space = ch => !ch || /\s/.test(ch) ? 0.17 : 0;                                  // a space already gives some room
    span.style.marginLeft = `${Math.max(0, left - space(beside(false))).toFixed(3)}em`;
    span.style.marginRight = `${Math.max(0, right - space(beside(true))).toFixed(3)}em`;
  });
}
function drawRings() {
  roomForRings();
  document.querySelectorAll('.mod').forEach(box => {
    box.querySelectorAll('.loop').forEach((span, i) => {
      let svg = span.querySelector(':scope > .ring');
      if (!svg) {
        span.insertAdjacentHTML('beforeend', '<svg class="ring" aria-hidden="true"><path/></svg>');
        svg = span.querySelector(':scope > .ring');
      }
      const f = parseFloat(getComputedStyle(span).fontSize), line = ringLine(f);
      const m = inkOf(span.textContent, span), tall = inkOf('lfgy', span);                // every circle is as high as a tall letter and one with a tail
      if (!span.offsetHeight) return;
      let mark = span.querySelector(':scope > .base');                                    // an invisible mark that stands on the baseline
      if (!mark) { span.insertAdjacentHTML('beforeend', '<i class="base"></i>'); mark = span.querySelector(':scope > .base'); }
      const base = mark.offsetTop + mark.offsetHeight, right = mark.offsetLeft + m.right - m.width;
      const x = -m.left - f * RING.x, y = base - tall.up - f * RING.y - line / 2;
      const W = right + f * RING.x - x, H = base + tall.down + f * RING.y + line / 2 - y, r = H / 2;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      Object.assign(svg.style, { left: `${x}px`, top: `${y}px`, width: `${W}px`, height: `${H}px` });
      const path = svg.querySelector('path');
      path.setAttribute('d', `M ${r} ${H} L ${W - r} ${H} A ${r} ${r} 0 0 0 ${W - r} 0 L ${r} 0 A ${r} ${r} 0 0 0 ${r} ${H} Z`);
      path.style.strokeWidth = `${line}px`;
      path.style.setProperty('--len', path.getTotalLength());
      path.style.setProperty('--delay', `${0.5 + i * 0.6}s`);
    });
  });
}

// the cover's orange line: it circles the name, then runs down and across, and leaves the
// square where the line on the red half of the cover (right below) picks it up
function drawCoverLine() {
  const m = grid.querySelector('.mod--title');
  if (!m) return;
  const svg = m.querySelector('.cover-line'), nm = m.querySelector('.nm');
  if (!svg) { coverScript(m); return; }
  const W = m.clientWidth, H = m.clientHeight;
  const box = m.getBoundingClientRect(), b = nm.getBoundingClientRect();
  const x0 = b.left - box.left - b.height * 0.32, x1 = b.right - box.left + b.height * 0.32;
  const y0 = b.top - box.top - b.height * 0.04, y1 = b.bottom - box.top + b.height * 0.04;
  const r = (y1 - y0) / 2, down = x0 + r * 0.9;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const path = svg.querySelector('path');
  path.setAttribute('d', `M ${x1 - r} ${y1} L ${x0 + r} ${y1} A ${r} ${r} 0 0 1 ${x0 + r} ${y0} L ${x1 - r} ${y0} ` +
    `A ${r} ${r} 0 0 1 ${x1 - r} ${y1} M ${down} ${y1} L ${down} ${H * 0.917} L ${W * 0.56} ${H * 0.917} L ${W * 0.56} ${H + 2}`);
  path.style.setProperty('--len', path.getTotalLength());
}

// everything appears as you scroll, every time, up or down: the text rises in, the images
// uncover themselves, the grid lines and the orange circles draw. Once a square has left the
// screen it all pulls back, so it can appear again. Scrolling down things come in from below,
// scrolling up from above.
let io;
function observe() {
  io?.disconnect();
  io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.remove('is-hidden');
    if (el.dataset.seen) return;
    el.dataset.seen = '1';                                   // these two only happen the first time
    if (el.classList.contains('mod--stat')) countUp(el);
  }), { rootMargin: '-6% 0px -8% 0px', threshold: 0.12 });

  lineIO?.disconnect();
  lineIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.intersectionRatio >= 0.08) e.target.classList.remove('lines-out');
    else if (!e.isIntersecting) {
      const below = e.boundingClientRect.top > innerHeight / 2;
      e.target.style.setProperty('--from', below ? '36px' : '-36px');
      e.target.style.setProperty('--wipe', below ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)');
      e.target.classList.add('lines-out', 'is-hidden');
    }
  }), { threshold: [0, 0.08] });
  document.querySelectorAll('.mod').forEach(m => { m.classList.add('lines-out'); io.observe(m); lineIO.observe(m); });
}
let lineIO;

function countUp(el) {
  const big = el.querySelector('.big');
  const final = big.dataset.count;
  const m = final.match(/^(\d+)(.*)$/);
  if (!m) return;
  const target = +m[1], rest = m[2];
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / 1100);
    big.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + rest;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------------- the weft: a thread that travels along the grid lines ----------------
// It runs left to right along one row line, down the edge, right to left along
// the next — the path of a weft thread — and draws itself as you scroll.

const NS = 'http://www.w3.org/2000/svg';
const weftSVG = document.createElementNS(NS, 'svg');
weftSVG.classList.add('weft');
const weftPath = document.createElementNS(NS, 'path');
weftSVG.appendChild(weftPath);
let weftLen = 0;

function drawWeft() {
  const W = grid.clientWidth, H = grid.scrollHeight;
  const cols = parseInt(getComputedStyle(grid).getPropertyValue('--cols')) || 4;
  const row = W / cols;
  const rows = Math.round(H / row);
  const inset = 3;
  const inverted = document.body.classList.contains('book--inverted');
  let d = '', knots = '';
  for (let r = 1; r < rows; r++) {
    const y = r * row;
    const ltr = (r % 2 === 1) !== inverted;
    const x0 = ltr ? inset : W - inset, x1 = ltr ? W - inset : inset;
    d += (r === 1 ? `M${x0} ${y}` : ` L${x0} ${y}`) + ` L${x1} ${y}`;
    // a little woven loop where the thread turns at the edge
    knots += `<ellipse class="knot" cx="${x1 + (ltr ? -10 : 10)}" cy="${y + row / 2}" rx="5" ry="12"/>`;
  }
  weftSVG.setAttribute('viewBox', `0 0 ${W} ${H}`);
  weftSVG.innerHTML = '';
  weftPath.setAttribute('d', d);
  weftSVG.appendChild(weftPath);
  weftLen = weftPath.getTotalLength();
  weftPath.style.strokeDasharray = weftLen;
  onScroll();
}

function onScroll() {
  if (!weftLen) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  const k = max > 0 ? Math.min(1, (scrollY + innerHeight * 0.35) / (max + innerHeight * 0.35)) : 1;
  weftPath.style.strokeDashoffset = weftLen * (1 - k);
}
addEventListener('scroll', onScroll, { passive: true });

// ---------------- lightbox for the images ----------------

const lb = document.getElementById('lightbox');
grid.addEventListener('click', e => {
  const fig = e.target.closest('.mod--image');
  if (!fig) return;
  lb.querySelector('img').src = fig.querySelector('img').src;
  lb.querySelector('aside p').textContent = fig.querySelector('figcaption').textContent;
  lb.querySelector('.tag').textContent = fig.querySelector('.tag').textContent;
  lb.classList.add('open');
});
lb.addEventListener('click', () => lb.classList.remove('open'));
addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('open'); });

// ---------------- "Show associations" ----------------



// ---------------- routing ----------------

function route() {
  const h = location.hash.slice(1);
  const ch = h.match(/^ch(\d)/);
  const shown = BOOKS.filter(b => SHOWN.includes(b.id));
  const id = ch ? CHAPTER_BOOK[ch[1]] : (shown.find(b => h.startsWith(b.id)) || shown[0]).id;
  const book = shown.find(b => b.id === id) || shown[0];
  const showing = document.body.classList.contains(`book--${book.id}`);
  const assoc = document.body.classList.contains('show-assoc');
  if (!showing) build(book);
  else if (ch) document.getElementById(`ch${ch[1]}`)?.scrollIntoView({ behavior: 'smooth' });
  if (assoc) document.body.classList.add('show-assoc');
}
addEventListener('hashchange', route);

let resizeTimer, lastGridWidth = 0;
// also re-measure when only the grid's width changes (a scrollbar appearing), so squares stay exact
new ResizeObserver(() => {
  const w = grid.getBoundingClientRect().width;
  if (!lastGridWidth) { lastGridWidth = w; return; }
  if (Math.abs(w - lastGridWidth) < 1) return;
  lastGridWidth = w;
  dispatchEvent(new Event('resize'));
}).observe(grid);
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { document.querySelectorAll('.mod p, .mod blockquote, .mod ol').forEach(p => p.style.fontSize = ''); pack(); markEdges(); fitText(); drawRings(); drawCoverLine(); fitWriting(); observeWriting(); }, 150);
});

// the fonts are loaded first, so every text and every circle is measured with the right letters
const FONTS = ['400 16px "Euclid Circular A"', '500 16px "Euclid Circular A"', '400 16px "GT Flexa Trial"', '500 16px "GT Flexa Trial"', 'italic 300 16px "Canela Text Trial"'];
const fontsReady = document.fonts ? Promise.all(FONTS.map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
Promise.race([fontsReady, new Promise(done => setTimeout(done, 2500))]).then(route);
