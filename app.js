const GAMES = window.GAMES_DATA || [];

const CATEGORY_ORDER = [
  'Action & Fighting',
  'Drawing & Physics',
  'Cards & Tabletop',
  'Party & Social',
  'Solo & Chill',
];

const presentCategories = Array.from(new Set(GAMES.map((g) => g.category)));
presentCategories.sort((a, b) => {
  const ia = CATEGORY_ORDER.indexOf(a);
  const ib = CATEGORY_ORDER.indexOf(b);
  if (ia === -1 && ib === -1) return a.localeCompare(b);
  if (ia === -1) return 1;
  if (ib === -1) return -1;
  return ia - ib;
});
const CATEGORIES = ['All', ...presentCategories];

let activeCategory = 'All';
let searchQuery = '';

const heroCountEl = document.getElementById('hero-count');
const gridEl = document.getElementById('games-grid');
const pillsEl = document.getElementById('filter-pills');
const searchEl = document.getElementById('search-input');
const metaEl = document.getElementById('results-meta');
const emptyEl = document.getElementById('empty-state');
const resetBtn = document.getElementById('reset-filters');

if (heroCountEl) {
  heroCountEl.textContent = `${GAMES.length} Live Browser Games · Instant Play`;
}

// Lightbox state
const lb = document.getElementById('lightbox');
const lbBackdrop = document.getElementById('lightbox-backdrop');
const lbImg = document.getElementById('lightbox-img');
const lbGame = document.getElementById('lightbox-game');
const lbCaption = document.getElementById('lightbox-caption');
const lbPlay = document.getElementById('lightbox-play');
const lbThumbs = document.getElementById('lightbox-thumbs');
const lbClose = document.getElementById('lightbox-close');
const lbPrev = document.getElementById('lightbox-prev');
const lbNext = document.getElementById('lightbox-next');

let lbCurrentGame = null;
let lbCurrentIndex = 0;

function renderPills() {
  pillsEl.innerHTML = '';
  for (const cat of CATEGORIES) {
    const count = cat === 'All' ? GAMES.length : GAMES.filter((g) => g.category === cat).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(cat === activeCategory));
    btn.innerHTML = `${cat}<span class="pill-count">${count}</span>`;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      renderPills();
      renderGrid();
    });
    pillsEl.appendChild(btn);
  }
}

function matchesFilters(game) {
  if (activeCategory !== 'All' && game.category !== activeCategory) return false;
  if (!searchQuery) return true;
  const hay = [game.name, game.tagline, game.description, game.category, game.players, ...(game.tags || [])]
    .join(' ')
    .toLowerCase();
  return hay.includes(searchQuery);
}

function hostFromUrl(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function createCard(game) {
  let activeShot = 0;
  const shots = game.shots && game.shots.length ? game.shots : [];

  const article = document.createElement('article');
  article.className = 'game-card';
  article.id = game.id;

  // Gallery
  const gallery = document.createElement('div');
  gallery.className = 'card-gallery';

  if (shots.length > 0) {
    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'main-shot-btn';
    mainBtn.setAttribute('aria-label', `View ${game.name} screenshots full-screen`);

    const mainImg = document.createElement('img');
    mainImg.src = shots[0].src;
    mainImg.alt = `${game.name} — ${shots[0].label}`;
    mainImg.loading = 'lazy';

    const labelEl = document.createElement('span');
    labelEl.className = 'shot-overlay-label';
    labelEl.textContent = shots[0].label;

    const expandEl = document.createElement('span');
    expandEl.className = 'shot-expand-hint';
    expandEl.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`;

    mainBtn.append(mainImg, labelEl, expandEl);
    mainBtn.addEventListener('click', () => openLightbox(game, activeShot));

    const strip = document.createElement('div');
    strip.className = 'thumb-strip';

    const thumbBtns = shots.map((shot, idx) => {
      const tBtn = document.createElement('button');
      tBtn.type = 'button';
      tBtn.className = idx === 0 ? 'thumb-btn active' : 'thumb-btn';
      tBtn.setAttribute('aria-label', `${game.name}: ${shot.label}`);
      const tImg = document.createElement('img');
      tImg.src = shot.src;
      tImg.alt = `${game.name} thumbnail — ${shot.label}`;
      tImg.loading = 'lazy';
      tBtn.appendChild(tImg);
      tBtn.addEventListener('click', () => {
        activeShot = idx;
        mainImg.src = shot.src;
        mainImg.alt = `${game.name} — ${shot.label}`;
        labelEl.textContent = shot.label;
        thumbBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
      });
      strip.appendChild(tBtn);
      return tBtn;
    });

    gallery.append(mainBtn, strip);
  }

  // Body
  const body = document.createElement('div');
  body.className = 'card-body';

  const top = document.createElement('div');
  top.className = 'card-top';
  const title = document.createElement('h2');
  title.className = 'game-title';
  title.textContent = game.name;
  top.appendChild(title);

  const tagline = document.createElement('p');
  tagline.className = 'game-tagline';
  tagline.textContent = game.tagline || '';

  const desc = document.createElement('p');
  desc.className = 'game-desc';
  desc.textContent = game.description || '';

  const metaRow = document.createElement('div');
  metaRow.className = 'meta-row';
  metaRow.innerHTML = [
    `<span class="tag tag-players">${game.players}</span>`,
    `<span class="tag tag-cat">${game.category}</span>`,
    ...(game.tags || []).map((t) => `<span class="tag">${t}</span>`),
  ].join('');

  const footer = document.createElement('div');
  footer.className = 'card-footer';
  footer.innerHTML = `
    <span class="game-host">${hostFromUrl(game.url)}</span>
    <a class="btn-play" href="${game.url}" target="_blank" rel="noopener noreferrer">
      Play Now
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M7 17L17 7M7 7h10v10"></path>
      </svg>
    </a>
  `;

  body.append(top, tagline, desc, metaRow, footer);
  article.append(gallery, body);
  return article;
}

function renderGrid() {
  const filtered = GAMES.filter(matchesFilters);
  gridEl.innerHTML = '';

  if (filtered.length === 0) {
    emptyEl.hidden = false;
    metaEl.textContent = '0 games shown';
    return;
  }

  emptyEl.hidden = true;
  metaEl.textContent =
    filtered.length === GAMES.length
      ? `Showing all ${GAMES.length} games`
      : `Showing ${filtered.length} of ${GAMES.length} games`;

  for (const game of filtered) {
    gridEl.appendChild(createCard(game));
  }
}

// Lightbox functions
function openLightbox(game, index) {
  lbCurrentGame = game;
  lbCurrentIndex = index;
  updateLightbox();
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  lbClose.focus();
}

function closeLightbox() {
  lb.hidden = true;
  document.body.style.overflow = '';
  lbCurrentGame = null;
}

function updateLightbox() {
  if (!lbCurrentGame) return;
  const shot = lbCurrentGame.shots[lbCurrentIndex];
  lbGame.textContent = lbCurrentGame.name;
  lbCaption.textContent = `${shot.label} (${lbCurrentIndex + 1} / ${lbCurrentGame.shots.length})`;
  lbPlay.href = lbCurrentGame.url;
  lbImg.src = shot.src;
  lbImg.alt = `${lbCurrentGame.name} — ${shot.label}`;

  lbThumbs.innerHTML = '';
  lbCurrentGame.shots.forEach((s, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = idx === lbCurrentIndex ? 'thumb-btn active' : 'thumb-btn';
    b.setAttribute('aria-label', s.label);
    const im = document.createElement('img');
    im.src = s.src;
    im.alt = s.label;
    b.appendChild(im);
    b.addEventListener('click', () => {
      lbCurrentIndex = idx;
      updateLightbox();
    });
    lbThumbs.appendChild(b);
  });
}

function stepLightbox(delta) {
  if (!lbCurrentGame) return;
  const n = lbCurrentGame.shots.length;
  lbCurrentIndex = (lbCurrentIndex + delta + n) % n;
  updateLightbox();
}

lbClose.addEventListener('click', closeLightbox);
lbBackdrop.addEventListener('click', closeLightbox);
lbPrev.addEventListener('click', () => stepLightbox(-1));
lbNext.addEventListener('click', () => stepLightbox(1));

document.addEventListener('keydown', (e) => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
  else if (e.key === 'ArrowRight') stepLightbox(1);
});

searchEl.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  renderGrid();
});

resetBtn.addEventListener('click', () => {
  activeCategory = 'All';
  searchQuery = '';
  searchEl.value = '';
  renderPills();
  renderGrid();
});

renderPills();
renderGrid();
