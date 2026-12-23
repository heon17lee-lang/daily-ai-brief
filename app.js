// DAILY AI BRIEF 아카이브. Supabase 의 cards 표(카드 1장이 1줄)를 읽어 화면을 그린다.
// 화면은 주소 끝의 # 으로 바뀐다
//   #               최신 브리프와 지난 브리프 목록
//   #archive        같은 화면에서 지난 브리프 목록으로 이동
//   #2026-12-23     그날 게시글 (카드 1번부터)
//   #2026-12-23/3   그날 게시글의 3번 카드
'use strict';
const { url: SUPABASE = '', key: KEY = '' } = window.BRIEF || {};
const view = document.getElementById('view'), zoom = document.getElementById('zoom');
const phone = matchMedia('(max-width: 700px)');
let posts = []; // 최신 글이 맨 앞. { date, cards: [카드...], full: 해설까지 받았는지 }

// ───────── 글 받기 ─────────
async function get(address, options) {
  const res = await fetch(address, options);
  if (!res.ok) throw new Error(`글을 받지 못함 (${res.status})`);
  return res.json();
}
const rows = (query) => get(`${SUPABASE}/rest/v1/cards?${query}`, { headers: { apikey: KEY } });
function group(list, full) {
  const days = new Map();
  for (const c of list) days.set(c.date, [...(days.get(c.date) || []), c]);
  return [...days].map(([date, cards]) => ({ date, full, cards: cards.sort((a, b) => a.page - b.page) })).sort((a, b) => (a.date < b.date ? 1 : -1));
}
// 목록에는 제목과 이미지 주소만 받고, 해설은 그날 글을 열 때 받는다
async function loadList() {
  if (!SUPABASE) return group(await get('data/cards.json', { cache: 'no-cache' }), true);
  const all = [], SIZE = 1000;
  for (let from = 0; ; from += SIZE) {
    const part = await rows(`select=date,page,title,highlight,accent,image,thumb&order=date.desc,page.asc&limit=${SIZE}&offset=${from}`);
    all.push(...part);
    if (part.length < SIZE) return group(all, false);
  }
}
async function fill(post) {
  if (post.full) return;
  post.cards = await rows(`select=*&date=eq.${post.date}&order=page.asc`);
  post.full = true;
}

// ───────── 화면 조각 ─────────
// 글은 항상 글자로만 넣는다(태그로 해석하지 않음). el('a', { href: '#' }, '글자', 다른요소)
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'onclick') node.addEventListener('click', v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return node;
}
const DAYS = '일월화수목금토';
const dayOf = (date) => DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
const monthDay = (date) => `${+date.slice(5, 7)}월 ${+date.slice(8)}일`;
const longDate = (date) => `${monthDay(date)} ${dayOf(date)}요일`;
const to = (date, page) => `#${date}${page > 1 ? `/${page}` : ''}`;
const color = (c) => (/^#[0-9a-f]{6}$/i.test(c.accent || '') ? c.accent : '');
const picture = (c, alt, extra) => el('img', { src: c.image, alt, width: 1440, height: 1440, ...extra });

// 제목에서 강조할 말만 색을 입힌다
function headline(c) {
  const at = c.highlight ? c.title.indexOf(c.highlight) : -1;
  if (at < 0) return [c.title];
  const mark = el('span', {}, c.highlight);
  mark.style.color = color(c);
  return [c.title.slice(0, at), mark, c.title.slice(at + c.highlight.length)];
}
const titles = ({ date, cards }) => el('ol', { class: 'titles' }, cards.slice(1).map((c, k) => el('li', {}, el('a', { href: to(date, c.page) }, el('i', {}, String(k + 1)), el('b', {}, headline(c))))));

// 카드 해설. 기사 문장을 옮긴 것이 아니라 새로 쓴 글이다
function detail(c) {
  const part = (name, text) => text && el('section', {}, el('h3', {}, name), el('p', {}, text));
  const terms = Array.isArray(c.detail_terms) ? c.detail_terms : [];
  const box = el('div', { class: 'detail' },
    part('무슨 일인가요', c.detail_what), part('왜 눈여겨볼까요', c.detail_why), part('업무에 참고할 점', c.detail_tip),
    terms.length > 0 && el('section', {}, el('h3', {}, '용어 풀이'), el('dl', {}, terms.map((t) => [el('dt', {}, t.term), el('dd', {}, t.meaning)]))),
    c.note && el('p', { class: 'more' }, `※ ${c.note}`),
    c.source && el('p', { class: 'more' }, `발표: ${c.source}`));
  box.style.setProperty('--accent', color(c));
  return box;
}
function links(date, c) {
  const name = `${date}-card-${String(c.page).padStart(2, '0')}.jpg`, file = new URL(c.image, location.href);
  if (file.origin !== location.origin) file.searchParams.set('download', name); // 다른 주소의 이미지는 Supabase 가 파일로 내려 준다
  return [
    /^https?:\/\//i.test(c.link || '') && el('a', { href: c.link, target: '_blank', rel: 'noopener noreferrer' }, '원문 보기 ↗'),
    el('a', { href: file.href, download: name }, '이미지 저장'),
  ];
}
function dayLine(index) {
  const older = posts[index + 1], newer = posts[index - 1];
  return el('div', { class: 'day' },
    older && el('a', { class: 'older', href: to(older.date, 1) }, `← ${monthDay(older.date)}`),
    el('h1', {}, longDate(posts[index].date)),
    newer && el('a', { class: 'newer', href: to(newer.date, 1) }, `${monthDay(newer.date)} →`));
}
function archive() {
  const past = posts.slice(1);
  return el('section', { class: 'archive', id: 'past' }, el('h2', {}, '지난 브리프'),
    past.length ? past.map((p) => el('article', { class: 'post' },
      el('a', { href: to(p.date, 1), tabindex: -1, 'aria-hidden': 'true' }, el('img', { src: p.cards[0].thumb, alt: '', width: 400, height: 400, loading: 'lazy' })),
      el('div', {}, el('h3', {}, el('a', { href: to(p.date, 1) }, `${p.date.slice(0, 4)}년 ${monthDay(p.date)} (${dayOf(p.date)})`)),
        el('ol', {}, p.cards.slice(1).map((c, k) => el('li', {}, el('a', { href: to(p.date, c.page) }, `${k + 1}. ${c.title}`))))))) : el('p', { class: 'message' }, '아직 지난 브리프가 없습니다.'));
}

// ───────── PC 화면 ─────────
function desktopHome() {
  const { date, cards } = posts[0];
  return [
    el('section', { class: 'latest' },
      el('a', { class: 'cover', href: to(date, 1) }, picture(cards[0], `${longDate(date)} 표지`)),
      el('div', {}, el('h1', {}, longDate(date)), el('p', {}, `오늘의 핵심 AI 뉴스 ${cards.length - 1}건`), titles(posts[0]),
        el('a', { class: 'button', href: to(date, 1) }, `카드 ${cards.length}장 넘겨보기`))),
    archive(),
  ];
}
// 카드를 누르면 뒤집힌다. 앞면은 카드 이미지, 뒷면은 해설(표지는 오늘의 뉴스 목록)
function desktopDay(index, page) {
  const post = posts[index], { date, cards } = post, c = cards[page - 1], cover = page === 1;
  const arrow = (n, sign, name) => el('a', { class: `arrow${n < 1 || n > cards.length ? ' off' : ''}`, href: to(date, Math.min(cards.length, Math.max(1, n))), 'data-turn': true, 'aria-label': name }, sign);
  const front = el('button', { class: 'face front', type: 'button', 'aria-label': `${page}번 카드. ${c.title}. 누르면 뒷면이 나옵니다` }, picture(c, ''));
  const back = el('div', { class: 'face back', tabindex: -1, 'aria-label': '카드 뒷면' },
    el('div', { class: 'tag' }, cover ? longDate(date) : c.category || ''), el('h2', {}, cover ? '오늘의 뉴스' : c.title), cover ? titles(post) : detail(c));
  const flip = el('div', { class: 'flip' }, front, back), button = el('button', { class: 'flipper', type: 'button' });
  const turnOver = (on) => {
    flip.classList.toggle('turned', on);
    front.inert = on; back.inert = !on;
    button.textContent = on ? '앞면 보기' : cover ? '뒷면에서 목록 보기' : '뒷면에서 자세히 보기';
    if (on) { back.scrollTop = 0; back.focus({ preventScroll: true }); }
  };
  turnOver(false);
  flip.addEventListener('click', (e) => { if (!e.target.closest('a') && getSelection().isCollapsed) turnOver(!flip.classList.contains('turned')); });
  button.addEventListener('click', () => turnOver(!flip.classList.contains('turned')));
  if (cards[page]) new Image().src = cards[page].image; // 다음 카드를 미리 받아 두어 넘길 때 끊기지 않게 한다
  return [
    dayLine(index),
    el('div', { class: 'stage' }, arrow(page - 1, '‹', '이전 카드'), el('div', { class: 'scene' }, flip), arrow(page + 1, '›', '다음 카드')),
    el('div', { class: 'links' }, button, links(date, c), el('button', { type: 'button', onclick: () => { zoom.firstChild.src = c.image; zoom.firstChild.alt = c.title; zoom.showModal(); } }, '크게 보기')),
    el('div', { class: 'strip' }, cards.map((x) => el('a', { href: to(date, x.page), 'data-turn': true, 'aria-label': `${x.page}번 카드. ${x.title}`, 'aria-current': x === c && 'true' }, el('img', { src: x.thumb, alt: '', width: 400, height: 400 })))),
  ];
}

// ───────── 모바일 화면 ─────────
// 카드가 화면 폭을 채우고, 옆으로 밀면 넘어간다. 카드 아래 글도 함께 바뀐다
let slides = null; // 지금 떠 있는 카드 묶음 { date, move(쪽) }
function mobileDay(index, page) {
  const post = posts[index], { date, cards } = post;
  const frames = cards.map((c) => el('div', { class: 'frame' }, el('img', { alt: `${c.page}번 카드. ${c.title}`, width: 1440, height: 1440 })));
  const track = el('div', { class: 'track', tabindex: 0, 'aria-label': '카드. 옆으로 밀어 넘기기' }, frames);
  const dots = el('div', { class: 'dots' }, cards.map((c) => el('a', { href: to(date, c.page), 'aria-label': `${c.page}번 카드` })));
  const about = el('div', { class: 'about' });
  let now = 0;
  const update = (n) => {
    if (n === now) return;
    now = n;
    const c = cards[n - 1];
    for (const k of [n - 1, n, n + 1]) if (cards[k - 1] && !frames[k - 1].firstChild.src) frames[k - 1].firstChild.src = cards[k - 1].image; // 보고 있는 카드와 양옆만 받는다
    [...dots.children].forEach((a, k) => (k + 1 === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    about.replaceChildren(...(n === 1
      ? [el('h2', {}, `오늘의 뉴스 ${cards.length - 1}건`), titles(post)]
      : [el('div', { class: 'tag' }, c.category || ''), el('h2', {}, headline(c)), !c.detail_what && c.body && el('p', { class: 'lead' }, c.body), detail(c), el('div', { class: 'links' }, links(date, c))].filter(Boolean)));
  };
  track.addEventListener('scroll', () => {
    const n = Math.min(cards.length, Math.max(1, Math.round(track.scrollLeft / track.clientWidth) + 1));
    if (n === now) return;
    update(n);
    history.replaceState(null, '', to(date, n)); // 주소만 바꾼다. 방문 기록은 쌓지 않는다
  }, { passive: true });
  update(page);
  slides = { date, move: (n, smooth) => { update(n); track.scrollTo({ left: (n - 1) * track.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); } };
  return [dayLine(index), track, dots, about, index === 0 && archive()];
}

// ───────── 화면 바꾸기 ─────────
// 주소에서 지금 보고 있는 글과 카드 번호를 읽는다. 게시글 주소가 아니면 null
function where() {
  const m = /^#(\d{4}-\d{2}-\d{2})(?:\/(\d+))?$/.exec(location.hash);
  if (!m) return null;
  const index = posts.findIndex((p) => p.date === m[1]);
  return { index, page: index < 0 ? 0 : Math.min(posts[index].cards.length, Math.max(1, +(m[2] || 1))) };
}
const put = (...nodes) => view.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
const failed = (e) => { console.error(e); put(el('p', { class: 'message' }, '브리프를 불러오지 못했습니다. 잠시 뒤 새로 고침 해 주세요.')); };
let shown = '', turn = 0;
async function show() {
  const mine = ++turn, at = where(), toPast = location.hash === '#archive';
  if (zoom.open) zoom.close();
  document.title = at && at.index >= 0 ? `${longDate(posts[at.index].date)} · DAILY AI BRIEF` : 'DAILY AI BRIEF';
  const tab = toPast || (at && at.index !== 0) ? 'archive' : 'home';
  document.querySelectorAll('.bar nav a').forEach((a) => (a.dataset.to === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (!posts.length) return put(el('p', { class: 'message' }, '아직 올라온 브리프가 없습니다.'));
  if (at && at.index < 0) { shown = ''; slides = null; return put(el('p', { class: 'message' }, '이 날짜의 브리프가 없습니다. ', el('a', { href: '#' }, '최신 브리프로 가기 →'))); }

  // 모바일의 첫 화면은 최신 글이다. PC 의 첫 화면은 표지와 목록이다
  const index = at ? at.index : 0, page = at ? at.page : 1, small = phone.matches;
  if (at || small) {
    try { await fill(posts[index]); } catch (e) { shown = ''; slides = null; return failed(e); }
    if (mine !== turn) return; // 받는 사이에 다른 화면으로 옮겨 갔다
  }
  const name = `${small ? '모바일' : 'PC'} ${at || small ? posts[index].date : '홈'}`;
  if (small) {
    if (name === shown && slides) { slides.move(page, !toPast); } else { put(mobileDay(index, page)); slides.move(page); }
  } else {
    slides = null;
    put(at ? desktopDay(index, page) : desktopHome());
  }
  if (toPast) document.getElementById('past').scrollIntoView();
  else if (small || name !== shown || !at) window.scrollTo(0, 0);
  shown = name;
}

// PC 에서 카드끼리 넘길 때는 방문 기록을 쌓지 않는다. 뒤로 가기를 한 번 누르면 카드를 열기 전 화면으로 돌아간다
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-turn]');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); location.replace(a.getAttribute('href')); }
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || zoom.open || phone.matches) return;
  const at = where();
  if (!at || at.index < 0) return;
  if (e.key === 'Escape' && view.querySelector('.turned')) return view.querySelector('.flipper').click();
  const page = at.page + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0);
  if (page !== at.page && page >= 1 && page <= posts[at.index].cards.length) location.replace(to(posts[at.index].date, page));
});
zoom.addEventListener('click', () => zoom.close());
window.addEventListener('hashchange', show);
phone.addEventListener('change', show);
let width = innerWidth; // 화면을 돌리면 카드 자리를 다시 맞춘다
window.addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; const at = where(); if (slides) slides.move(at && at.index >= 0 ? at.page : 1); } });

loadList().then((list) => { posts = list; return show(); }).catch(failed);
