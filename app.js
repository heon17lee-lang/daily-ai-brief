// DAILY AI BRIEF 아카이브. 글 목록(data/posts.json)을 읽어 화면을 그린다.
// 화면은 주소 끝의 # 으로 바뀐다
//   #               최신 브리프 + 지난 브리프 목록
//   #archive        같은 화면에서 지난 브리프 목록으로 이동
//   #2026-12-23     그날 게시글 (카드 1번부터)
//   #2026-12-23/3   그날 게시글의 3번 카드
'use strict';
const view = document.getElementById('view'), zoom = document.getElementById('zoom');
let posts = []; // 최신 글이 맨 앞. { date, cards: [{ image, thumb, title, highlight, accent, category, body, note, source, link }] }

// 글은 항상 글자로만 넣는다(태그로 해석하지 않음). el('a', { href: '#' }, '글자', 다른요소)
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'onclick') node.addEventListener('click', v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
const DAYS = '일월화수목금토';
const dayOf = (date) => DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
const longDate = (date) => `${+date.slice(5, 7)}월 ${+date.slice(8)}일 ${dayOf(date)}요일`;
const shortDate = (date) => `${date.slice(0, 4)}년 ${+date.slice(5, 7)}월 ${+date.slice(8)}일 (${dayOf(date)})`;
const to = (date, page) => `#${date}${page > 1 ? `/${page}` : ''}`;
const isWeb = (url) => /^https?:\/\//i.test(url || '');

// 제목에서 강조할 말만 색을 입힌다
function headline({ title, highlight, accent }) {
  const at = highlight ? title.indexOf(highlight) : -1;
  if (at < 0) return [title];
  const mark = el('span', {}, highlight);
  if (/^#[0-9a-f]{6}$/i.test(accent || '')) mark.style.color = accent;
  return [title.slice(0, at), mark, title.slice(at + highlight.length)];
}

function home() {
  const [latest, ...past] = posts, [cover, ...news] = latest.cards;
  return [
    el('section', { class: 'latest' },
      el('a', { class: 'cover', href: to(latest.date, 1) }, el('img', { src: cover.image, alt: `${longDate(latest.date)} 표지`, width: 1440, height: 1440 })),
      el('div', {},
        el('h1', {}, longDate(latest.date)),
        el('p', {}, `오늘의 핵심 AI 뉴스 ${news.length}건`),
        el('ol', {}, ...news.map((c, k) => el('li', {}, el('a', { href: to(latest.date, k + 2) }, el('span', {}, String(k + 1)), el('b', {}, ...headline(c)))))),
        el('a', { class: 'button', href: to(latest.date, 1) }, `카드 ${latest.cards.length}장 넘겨보기`))),
    el('section', { class: 'archive', id: 'past' },
      el('h2', {}, '지난 브리프'),
      ...(past.length ? past.map(post) : [el('p', { class: 'message' }, '아직 지난 브리프가 없습니다.')])),
  ];
}
function post({ date, cards: [cover, ...news] }) {
  return el('article', { class: 'post' },
    el('a', { href: to(date, 1), tabindex: -1, 'aria-hidden': 'true' }, el('img', { src: cover.thumb, alt: '', width: 400, height: 400, loading: 'lazy' })),
    el('div', {},
      el('h3', {}, el('a', { href: to(date, 1) }, shortDate(date))),
      el('ol', {}, ...news.map((c, k) => el('li', {}, el('a', { href: to(date, k + 2) }, `${k + 1}. ${c.title}`))))));
}

function viewer(index, page) {
  const { date, cards } = posts[index], c = cards[page - 1], older = posts[index + 1], newer = posts[index - 1];
  const arrow = (n, sign, name) => el('a', { class: `arrow${n < 1 || n > cards.length ? ' off' : ''}`, href: to(date, Math.min(cards.length, Math.max(1, n))), 'data-turn': true, 'aria-label': name }, sign);
  return [
    el('div', { class: 'day' },
      older && el('a', { class: 'older', href: to(older.date, 1) }, `← ${+older.date.slice(5, 7)}월 ${+older.date.slice(8)}일`),
      el('h1', {}, longDate(date)),
      newer && el('a', { class: 'newer', href: to(newer.date, 1) }, `${+newer.date.slice(5, 7)}월 ${+newer.date.slice(8)}일 →`)),
    el('div', { class: 'stage' },
      arrow(page - 1, '‹', '이전 카드'),
      el('button', { class: 'slide', type: 'button', 'aria-label': '카드 크게 보기', onclick: () => { zoom.firstChild.src = c.image; zoom.firstChild.alt = c.title; zoom.showModal(); } },
        el('img', { src: c.image, alt: `${page}번 카드. ${c.title}`, width: 1440, height: 1440 })),
      arrow(page + 1, '›', '다음 카드')),
    el('div', { class: 'strip' }, ...cards.map((x, k) => el('a', { href: to(date, k + 1), 'data-turn': true, 'aria-label': `${k + 1}번 카드. ${x.title}`, 'aria-current': k + 1 === page && 'true' }, el('img', { src: x.thumb, alt: '', width: 400, height: 400 })))),
    el('div', { class: 'about' },
      el('h2', {}, c.title),
      el('div', { class: 'links' },
        isWeb(c.link) && el('a', { href: c.link, target: '_blank', rel: 'noopener noreferrer' }, '원문 보기 ↗'),
        el('a', { href: c.image, download: `${date}-card-${String(page).padStart(2, '0')}.jpg` }, '이미지 저장')),
      c.body && el('p', { class: 'text' }, c.body),
      c.note && el('p', { class: 'note' }, `※ ${c.note}`),
      c.source && el('p', { class: 'note' }, `출처: ${c.source}`)),
  ];
}

// 주소에서 지금 보고 있는 글과 카드 번호를 읽는다. 게시글 화면이 아니면 null
function where() {
  const m = /^#(\d{4}-\d{2}-\d{2})(?:\/(\d+))?$/.exec(location.hash);
  if (!m) return null;
  const index = posts.findIndex((p) => p.date === m[1]);
  return index < 0 ? { index } : { index, page: Math.min(posts[index].cards.length, Math.max(1, +(m[2] || 1))) };
}
let shown = '';
function show() {
  const at = where(), name = at ? (at.index < 0 ? 'missing' : posts[at.index].date) : 'home';
  if (zoom.open) zoom.close();
  if (!posts.length) view.replaceChildren(el('p', { class: 'message' }, '아직 올라온 브리프가 없습니다.'));
  else if (!at) view.replaceChildren(...home());
  else if (at.index < 0) view.replaceChildren(el('p', { class: 'message' }, '이 날짜의 브리프가 없습니다. ', el('a', { href: '#' }, '최신 브리프로 가기 →')));
  else {
    view.replaceChildren(...viewer(at.index, at.page));
    const next = posts[at.index].cards[at.page]; // 다음 카드를 미리 받아 두어 넘길 때 끊기지 않게 한다
    if (next) new Image().src = next.image;
  }
  document.title = at && at.index >= 0 ? `${longDate(posts[at.index].date)} · DAILY AI BRIEF` : 'DAILY AI BRIEF';
  const archive = location.hash === '#archive', now = archive || (at && at.index !== 0) ? 'archive' : 'home';
  document.querySelectorAll('.bar nav a').forEach((a) => (a.dataset.to === now ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (archive && posts.length) document.getElementById('past').scrollIntoView();
  else if (shown !== name || name === 'home') window.scrollTo(0, 0);
  shown = name;
}

// 카드끼리 넘길 때는 방문 기록을 쌓지 않는다. 뒤로 가기를 한 번 누르면 카드를 열기 전 화면으로 돌아간다
const turn = (hash) => location.replace(hash);
function step(n) {
  const at = where();
  if (!at || at.index < 0 || zoom.open) return;
  const page = at.page + n;
  if (page >= 1 && page <= posts[at.index].cards.length) turn(to(posts[at.index].date, page));
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-turn]');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); turn(a.getAttribute('href')); }
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
let from = null; // 손가락으로 밀어 넘기기
view.addEventListener('touchstart', (e) => { from = e.touches.length === 1 && e.target.closest('.stage') ? e.touches[0] : null; }, { passive: true });
view.addEventListener('touchend', (e) => {
  if (!from) return;
  const x = e.changedTouches[0].clientX - from.clientX, y = e.changedTouches[0].clientY - from.clientY;
  from = null;
  if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) step(x < 0 ? 1 : -1);
}, { passive: true });
zoom.addEventListener('click', () => zoom.close());
window.addEventListener('hashchange', show);

async function load() {
  const res = await fetch('data/posts.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`목록을 받지 못함 (${res.status})`);
  return (await res.json()).filter((p) => p.cards.length).sort((a, b) => (a.date < b.date ? 1 : -1));
}
load().then((list) => { posts = list; show(); }).catch((e) => {
  console.error(e);
  view.replaceChildren(el('p', { class: 'message' }, '브리프를 불러오지 못했습니다. 잠시 뒤 새로 고침 해 주세요.'));
});
