/* ================================================================
   TOPNOTCHTHRIFTZ — Store Logic
   Products are managed via /admin and stored in localStorage.
   ================================================================ */

'use strict';

const PRODUCTS_KEY = 'tnt_products';

// ----------------------------------------------------------------
// LOAD PRODUCTS FROM LOCALSTORAGE (managed via Admin panel)
// ----------------------------------------------------------------
let PRODUCTS = [];

function loadProducts() {
  try {
    PRODUCTS = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
  } catch (e) {
    PRODUCTS = [];
  }
}

// ----------------------------------------------------------------
// UTILITY
// ----------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

function getConditionMeta(rating) {
  return [
    null,
    { label: 'Poor',  cls: 'on-1' },
    { label: 'Fair',  cls: 'on-2' },
    { label: 'Good',  cls: 'on-3' },
    { label: 'Great', cls: 'on-4' },
    { label: 'Mint',  cls: 'on-5' },
  ][rating];
}

function tagClass(tag) {
  const map = {
    '1-OF-1':  'tag-rare',
    'RARE':    'tag-rare',
    'NEW DROP':'tag-new',
    'MINT':    'tag-mint',
    'HOT':     'tag-hot',
    'Y2K':     'tag-y2k',
  };
  return map[tag] || 'tag-new';
}

let toastTimer;
function showToast(msg) {
  const toast = $('toast');
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ----------------------------------------------------------------
// STATE
// ----------------------------------------------------------------
const state = {
  activeFilter: 'all',
  searchQuery: '',
  sortBy: 'default',
  cart: [],
  cartOpen: false,
  statsAnimated: false,
};

// ----------------------------------------------------------------
// FILTER & SORT
// ----------------------------------------------------------------
function getFiltered() {
  let list = [...PRODUCTS];

  if (state.activeFilter !== 'all')
    list = list.filter(p => p.category === state.activeFilter);

  if (state.searchQuery.trim()) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q));
  }

  switch (state.sortBy) {
    case 'price-asc':   list.sort((a, b) => a.price - b.price);            break;
    case 'price-desc':  list.sort((a, b) => b.price - a.price);            break;
    case 'condition':   list.sort((a, b) => b.condition - a.condition);    break;
    case 'available':   list.sort((a, b) => (a.isSold ? 1 : 0) - (b.isSold ? 1 : 0)); break;
  }

  return list;
}

// ----------------------------------------------------------------
// RENDER CARD
// ----------------------------------------------------------------
function buildConditionPips(rating) {
  const meta = getConditionMeta(rating);
  if (!meta) return '';
  const pips = Array.from({ length: 5 }, (_, i) =>
    `<div class="pip ${i < rating ? `on ${meta.cls}` : ''}"></div>`
  ).join('');
  return `
    <div class="card-condition">
      <div class="condition-pips">${pips}</div>
      <span class="condition-text">${meta.label} Condition</span>
    </div>
  `;
}

function buildCard(product, index) {
  const imgHTML = product.image
    ? `<img class="card-img" src="${product.image}" alt="${product.name}" loading="lazy" />`
    : `<div class="card-placeholder" style="background:${product.gradient || '#111'}">
         <span class="card-placeholder-emoji">${product.emoji || '👕'}</span>
         <span class="card-placeholder-label">${(product.categoryLabel || '').toUpperCase()}</span>
       </div>`;

  const tagHTML = product.tag
    ? `<span class="card-tag ${tagClass(product.tag)}">${product.tag}</span>`
    : '';

  const soldHTML = product.isSold
    ? `<div class="sold-stamp-wrap"><span class="sold-stamp">SOLD OUT</span></div>`
    : '';

  const overlayHTML = product.isSold ? '' : `
    <div class="card-overlay">
      <button class="btn-add-cart" data-id="${product.id}">
        ADD TO BAG
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
      </button>
    </div>
  `;

  return `
    <article class="product-card ${product.isSold ? 'sold' : ''}"
             data-id="${product.id}"
             role="listitem"
             aria-label="${product.name}"
             style="animation-delay: ${Math.min(index * 0.055, 0.5)}s">
      <div class="card-image-wrap">
        ${imgHTML}
        ${soldHTML}
        <div class="card-tags">${tagHTML}</div>
        ${overlayHTML}
      </div>
      <div class="card-body">
        <p class="card-category">${product.categoryLabel || ''}</p>
        <h3 class="card-title">${product.name}</h3>
        <div class="card-measurements">
          <span class="meas-chip">Chest&nbsp;<strong>${product.measurements?.chest || '—'}</strong></span>
          <span class="meas-chip">Length&nbsp;<strong>${product.measurements?.length || '—'}</strong></span>
          <span class="meas-chip">Shoulder&nbsp;<strong>${product.measurements?.shoulder || '—'}</strong></span>
        </div>
        ${buildConditionPips(product.condition)}
        <div class="card-footer-row">
          <div>
            <div class="card-price">${formatINR(product.price)}</div>
            <span class="card-price-note">incl. of all taxes</span>
          </div>
          <span class="card-sku">#TNT-${String(product.id).slice(-6).toUpperCase()}</span>
        </div>
      </div>
    </article>
  `;
}

// ----------------------------------------------------------------
// EMPTY STORE STATE
// ----------------------------------------------------------------
function buildEmptyStore() {
  return `
    <div style="grid-column:1/-1; text-align:center; padding:5rem 2rem;">
      <div style="font-size:3.5rem; margin-bottom:1rem;">📦</div>
      <h3 style="font-family:'Bebas Neue',cursive; font-size:2rem; letter-spacing:0.08em; margin-bottom:0.5rem;">Store Launching Soon</h3>
      <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1.5rem;">New drops are being added. Check back soon! 🔥</p>
      <a href="admin.html" style="display:inline-block; background:var(--neon-green); color:#080808; border-radius:99px; padding:0.6rem 1.5rem; font-family:'Bebas Neue',cursive; font-size:1rem; letter-spacing:0.1em; text-decoration:none;">ADMIN → ADD PRODUCTS</a>
    </div>
  `;
}

// ----------------------------------------------------------------
// RENDER PRODUCTS
// ----------------------------------------------------------------
function renderProducts() {
  const grid     = $('productsGrid');
  const noRes    = $('noResults');
  const countEl  = $('productsCount');
  const filtered = getFiltered();

  // If store is completely empty (no products added yet)
  if (PRODUCTS.length === 0) {
    grid.innerHTML = buildEmptyStore();
    noRes.style.display = 'none';
    countEl.textContent = 'No items yet';
    return;
  }

  if (filtered.length === 0) {
    grid.innerHTML = '';
    noRes.style.display = 'block';
    countEl.textContent = 'No items found';
    return;
  }

  noRes.style.display = 'none';
  grid.innerHTML = filtered.map((p, i) => buildCard(p, i)).join('');

  const avail = filtered.filter(p => !p.isSold).length;
  const sold  = filtered.filter(p =>  p.isSold).length;
  countEl.textContent =
    `${filtered.length} item${filtered.length !== 1 ? 's' : ''} — ${avail} available · ${sold} sold`;

  // Attach add-to-cart listeners
  grid.querySelectorAll('.btn-add-cart[data-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.id); // IDs are strings
    });
  });
}

// ----------------------------------------------------------------
// CATEGORY TAB COUNTS
// ----------------------------------------------------------------
function updateTabCounts() {
  const countMap = { all: PRODUCTS.length };
  PRODUCTS.forEach(p => {
    countMap[p.category] = (countMap[p.category] || 0) + 1;
  });
  Object.entries(countMap).forEach(([cat, count]) => {
    const el = $(`count-${cat}`);
    if (el) el.textContent = count;
  });
}

// ----------------------------------------------------------------
// CART
// ----------------------------------------------------------------
function addToCart(productId) {
  const product = PRODUCTS.find(p => String(p.id) === String(productId));
  if (!product || product.isSold) return;

  if (state.cart.find(i => String(i.id) === String(productId))) {
    showToast('Already in your bag!');
    return;
  }

  state.cart.push(product);
  updateCartBadge(true);
  renderCartItems();
  showToast(`${product.name} added to bag 🔥`);
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(i => String(i.id) !== String(productId));
  updateCartBadge(false);
  renderCartItems();
}

function updateCartBadge(bump = false) {
  const badge = $('cartBadge');
  const count = state.cart.length;
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
  if (bump) {
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
  }
  $('cartCountLabel').textContent = `${count} item${count !== 1 ? 's' : ''}`;
}

function renderCartItems() {
  const itemsEl  = $('cartItems');
  const footerEl = $('cartFooter');

  if (state.cart.length === 0) {
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛍️</div>
        <p>Your bag is empty.</p>
        <small>Start copping 🔥</small>
      </div>`;
    footerEl.style.display = 'none';
    return;
  }

  itemsEl.innerHTML = state.cart.map(item => {
    const imgEl = item.image
      ? `<img class="cart-item-img" src="${item.image}" alt="${item.name}" />`
      : `<div class="cart-item-img" style="background:${item.gradient || '#111'}">${item.emoji || '👕'}</div>`;
    return `
      <div class="cart-item" data-id="${item.id}">
        ${imgEl}
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${formatINR(item.price)}</div>
          <div class="cart-item-sku">#TNT-${String(item.id).slice(-6).toUpperCase()}</div>
        </div>
        <button class="cart-item-remove" data-id="${item.id}" aria-label="Remove ${item.name}">
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>`;
  }).join('');

  const total = state.cart.reduce((s, i) => s + i.price, 0);
  $('cartTotal').textContent = formatINR(total);
  footerEl.style.display = 'block';

  itemsEl.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
  });
}

function openCart() {
  state.cartOpen = true;
  $('cartDrawer').classList.add('open');
  $('cartOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  state.cartOpen = false;
  $('cartDrawer').classList.remove('open');
  $('cartOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// ----------------------------------------------------------------
// CATEGORY FILTER
// ----------------------------------------------------------------
const CATEGORY_TITLES = {
  all:     'ALL DROPS',
  shirts:  '👔 SHIRTS',
  tshirts: '👕 T-SHIRTS',
  denim:   '👖 DENIM',
  rare:    '✨ RARE FINDS',
  retro:   '📼 RETRO COLLECTION',
  womens:  '👠 WOMEN\'S HUB',
};

function setFilter(filter) {
  state.activeFilter = filter;
  $('sectionTitle').textContent = CATEGORY_TITLES[filter] || 'ALL DROPS';

  document.querySelectorAll('.filter-tab').forEach(tab => {
    const isActive = tab.dataset.filter === filter;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive);
  });

  renderProducts();
}

// ----------------------------------------------------------------
// COUNTER ANIMATION
// ----------------------------------------------------------------
function animateCounter(el, target, duration = 1400) {
  const start = performance.now();
  const update = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target);
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function triggerStatsAnimation() {
  if (state.statsAnimated) return;
  state.statsAnimated = true;
  document.querySelectorAll('.stat-num[data-count]').forEach(el => {
    animateCounter(el, parseInt(el.dataset.count));
  });
}

// ----------------------------------------------------------------
// NAVBAR SCROLL
// ----------------------------------------------------------------
function initNavbar() {
  const navbar = $('navbar');
  let ticking  = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        navbar.classList.toggle('scrolled', window.scrollY > 60);
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

// ----------------------------------------------------------------
// OBSERVERS
// ----------------------------------------------------------------
function initObservers() {
  const statsObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      triggerStatsAnimation();
      statsObs.disconnect();
    }
  }, { threshold: 0.5 });

  const statsEl = $('heroStats');
  if (statsEl) statsObs.observe(statsEl);
}

// ----------------------------------------------------------------
// MOBILE MENU
// ----------------------------------------------------------------
function initMobileMenu() {
  const hamburger  = $('hamburger');
  const mobileMenu = $('mobileMenu');
  if (!hamburger || !mobileMenu) return;

  hamburger.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });

  mobileMenu.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

// ----------------------------------------------------------------
// TICKER DUPLICATE
// ----------------------------------------------------------------
function initTicker() {
  const track    = $('tickerTrack');
  if (!track) return;
  const original = track.querySelector('.ticker-content');
  if (original) track.appendChild(original.cloneNode(true));
}

// ----------------------------------------------------------------
// SEARCH
// ----------------------------------------------------------------
function initSearch() {
  let debounce;
  const input = $('searchInput');
  if (!input) return;
  input.addEventListener('input', (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      state.searchQuery = e.target.value;
      renderProducts();
    }, 280);
  });
}

// ----------------------------------------------------------------
// LISTEN FOR STORAGE CHANGES (admin updates while store is open)
// ----------------------------------------------------------------
window.addEventListener('storage', (e) => {
  if (e.key === PRODUCTS_KEY) {
    loadProducts();
    renderProducts();
    updateTabCounts();
  }
});

// ----------------------------------------------------------------
// INIT
// ----------------------------------------------------------------
function init() {
  // Load products from localStorage (admin panel manages these)
  loadProducts();

  renderProducts();
  updateTabCounts();
  renderCartItems();
  updateCartBadge();

  initNavbar();
  initObservers();
  initTicker();
  initSearch();
  initMobileMenu();

  // Cart
  $('cartBtn').addEventListener('click',   openCart);
  $('cartClose').addEventListener('click', closeCart);
  $('cartOverlay').addEventListener('click', closeCart);
  $('continueBtn').addEventListener('click', closeCart);

  // Checkout — Prepaid only
  $('checkoutBtn').addEventListener('click', () => {
    if (state.cart.length === 0) return;
    showToast('Redirecting to prepaid checkout... 🔒');
    setTimeout(closeCart, 1000);
  });

  // Category filters
  $('filterTabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.filter-tab');
    if (!tab) return;
    setFilter(tab.dataset.filter);
  });

  // Sort
  $('sortSelect').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderProducts();
  });

  // Reset button
  $('resetBtn').addEventListener('click', () => {
    state.searchQuery = '';
    const input = $('searchInput');
    if (input) input.value = '';
    setFilter('all');
    $('sortSelect').value = 'default';
    state.sortBy = 'default';
    renderProducts();
  });

  // Logo → scroll to top
  const logo = $('navLogo');
  if (logo) logo.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ESC closes cart
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.cartOpen) closeCart();
  });
}

document.addEventListener('DOMContentLoaded', init);
