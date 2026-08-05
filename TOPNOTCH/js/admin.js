/* ================================================================
   TOPNOTCHTHRIFTZ — Admin Panel Logic
   ================================================================ */

'use strict';

// ----------------------------------------------------------------
// CONSTANTS
// ----------------------------------------------------------------
const ADMIN_EMAIL    = 'admin@topnotchthriftz.com';
const ADMIN_PASSWORD = 'Topnotch@Admin123';
const AUTH_KEY       = 'tnt_admin_auth';
const PRODUCTS_KEY   = 'tnt_products';

const CATEGORY_LABELS = {
  shirts:  'Shirts',
  tshirts: 'T-Shirts',
  denim:   'Denim',
  rare:    'Rare Finds',
  retro:   'Retro Collection',
  womens:  "Women's Hub",
};

const CATEGORY_EMOJIS = {
  shirts: '👔', tshirts: '👕', denim: '👖',
  rare: '✨', retro: '📼', womens: '👠',
};

const CATEGORY_GRADIENTS = {
  shirts:  'linear-gradient(160deg, #3b1e08 0%, #1a0d04 60%, #0a0503 100%)',
  tshirts: 'linear-gradient(160deg, #1a0505 0%, #0d0303 60%, #050101 100%)',
  denim:   'linear-gradient(160deg, #0c1e38 0%, #060f1e 60%, #020609 100%)',
  rare:    'linear-gradient(160deg, #280848 0%, #140424 60%, #090212 100%)',
  retro:   'linear-gradient(160deg, #0a2818 0%, #05140c 60%, #020805 100%)',
  womens:  'linear-gradient(160deg, #280818 0%, #14040c 60%, #080206 100%)',
};

const CONDITION_LABELS = { 1:'Poor', 2:'Fair', 3:'Good', 4:'Great', 5:'Mint' };

// ----------------------------------------------------------------
// UTILITY
// ----------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
let toastTimer;

function showToast(msg, type = 'success') {
  const t = $('adminToast');
  clearTimeout(toastTimer);
  t.textContent = msg;
  t.className = `admin-toast toast-${type} show`;
  toastTimer = setTimeout(() => { t.classList.remove('show'); }, 3200);
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ----------------------------------------------------------------
// AUTH
// ----------------------------------------------------------------
function isAuthenticated() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return false;
    const data = JSON.parse(atob(raw));
    // Session valid for 7 days
    return data.email === ADMIN_EMAIL && (Date.now() - data.ts) < 7 * 24 * 60 * 60 * 1000;
  } catch { return false; }
}

function storeAuth(email) {
  const token = btoa(JSON.stringify({ email, ts: Date.now() }));
  localStorage.setItem(AUTH_KEY, token);
}

function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}

function showDashboard() {
  $('loginScreen').classList.add('hidden');
  $('adminApp').classList.remove('hidden');
  refreshDashboard();
}

function showLogin() {
  $('adminApp').classList.add('hidden');
  $('loginScreen').classList.remove('hidden');
}

// ----------------------------------------------------------------
// PRODUCT STORAGE
// ----------------------------------------------------------------
function loadStoredProducts() {
  try {
    return JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
  } catch { return []; }
}

function saveProducts(products) {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

// ----------------------------------------------------------------
// STATS
// ----------------------------------------------------------------
function refreshStats() {
  const products = loadStoredProducts();
  const avail  = products.filter(p => !p.isSold).length;
  const sold   = products.filter(p =>  p.isSold).length;
  const value  = products.filter(p => !p.isSold).reduce((s, p) => s + p.price, 0);

  $('statTotal').textContent     = products.length;
  $('statAvailable').textContent = avail;
  $('statSold').textContent      = sold;
  $('statValue').textContent     = formatINR(value);
}

// ----------------------------------------------------------------
// IMAGE HELPERS
// ----------------------------------------------------------------
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be under 5MB', 'error');
      return resolve(null);
    }
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function showPreview(src, nameText = '') {
  $('imagePreview').src       = src;
  $('imagePreviewName').textContent = nameText || 'Image selected';
  $('imagePreviewWrap').classList.remove('hidden');
}

function clearPreview() {
  $('imagePreview').src = '';
  $('imagePreviewName').textContent = '';
  $('imagePreviewWrap').classList.add('hidden');
  $('productImageFile').value = '';
  $('productImageUrl').value  = '';
}

// ----------------------------------------------------------------
// ADD PRODUCT FORM
// ----------------------------------------------------------------
function resetAddForm() {
  $('addProductForm').reset();
  clearPreview();
  $('addSoldLabel').textContent = 'Available for Purchase';
  $('fileUploadWrap').classList.remove('hidden');
  $('urlUploadWrap').classList.add('hidden');
}

async function handleAddProduct(e) {
  e.preventDefault();

  const title     = $('productTitle').value.trim();
  const category  = $('productCategory').value;
  const price     = parseInt($('productPrice').value);
  const condition = parseInt($('productCondition').value);
  const tag       = $('productTag').value;
  const isSold    = $('productIsSold').checked;
  const chest     = $('measChest').value.trim();
  const length    = $('measLength').value.trim();
  const shoulder  = $('measShoulder').value.trim();

  // Validation
  if (!title) { showToast('Product title is required', 'error'); $('productTitle').focus(); return; }
  if (!category) { showToast('Please select a category', 'error'); $('productCategory').focus(); return; }
  if (!price || price < 1) { showToast('Please enter a valid price', 'error'); $('productPrice').focus(); return; }
  if (!condition) { showToast('Please select condition rating', 'error'); $('productCondition').focus(); return; }

  // Image
  const imgType = document.querySelector('input[name="imageType"]:checked').value;
  let imageData = null;

  if (imgType === 'file') {
    const file = $('productImageFile').files[0];
    if (file) imageData = await fileToBase64(file);
  } else {
    const url = $('productImageUrl').value.trim();
    if (url) imageData = url;
  }

  const btn = $('addProductBtn');
  btn.disabled = true;
  btn.textContent = 'SAVING...';

  const newProduct = {
    id:            generateId(),
    name:          title,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    price,
    measurements: {
      chest:    chest    || '—',
      length:   length   || '—',
      shoulder: shoulder || '—',
    },
    condition,
    isSold,
    tag:      tag || null,
    emoji:    CATEGORY_EMOJIS[category],
    image:    imageData,
    gradient: CATEGORY_GRADIENTS[category],
    createdAt: new Date().toISOString(),
  };

  const products = loadStoredProducts();
  products.unshift(newProduct); // newest first
  saveProducts(products);

  showToast(`✅ "${title}" added to store!`);
  resetAddForm();
  refreshDashboard();

  btn.disabled = false;
  btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> ADD TO STORE`;

  // Scroll to inventory
  $('inventorySection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ----------------------------------------------------------------
// EDIT PRODUCT
// ----------------------------------------------------------------
function openEditModal(productId) {
  const products = loadStoredProducts();
  const product  = products.find(p => p.id === productId);
  if (!product) return;

  $('editProductId').value   = product.id;
  $('editTitle').value       = product.name;
  $('editCategory').value    = product.category;
  $('editPrice').value       = product.price;
  $('editCondition').value   = product.condition;
  $('editTag').value         = product.tag || '';
  $('editIsSold').checked    = product.isSold;
  $('editSoldLabel').textContent = product.isSold ? 'Marked as Sold Out' : 'Available for Purchase';
  $('editChest').value       = product.measurements?.chest    !== '—' ? product.measurements.chest    : '';
  $('editLength').value      = product.measurements?.length   !== '—' ? product.measurements.length   : '';
  $('editShoulder').value    = product.measurements?.shoulder !== '—' ? product.measurements.shoulder : '';
  $('editImageFile').value   = '';
  $('editImageUrl').value    = '';

  const editImgWrap = $('editCurrentImgWrap');
  if (product.image) {
    $('editCurrentImg').src = product.image;
    editImgWrap.classList.remove('hidden');
  } else {
    editImgWrap.classList.add('hidden');
  }

  $('editModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeEditModal() {
  $('editModal').classList.add('hidden');
  document.body.style.overflow = '';
}

async function handleEditSubmit(e) {
  e.preventDefault();

  const id        = $('editProductId').value;
  const title     = $('editTitle').value.trim();
  const category  = $('editCategory').value;
  const price     = parseInt($('editPrice').value);
  const condition = parseInt($('editCondition').value);
  const tag       = $('editTag').value;
  const isSold    = $('editIsSold').checked;
  const chest     = $('editChest').value.trim();
  const length    = $('editLength').value.trim();
  const shoulder  = $('editShoulder').value.trim();

  if (!title)     { showToast('Title required', 'error'); return; }
  if (!price || price < 1) { showToast('Valid price required', 'error'); return; }

  // Image update
  let imageData = null;
  const newFile = $('editImageFile').files[0];
  const newUrl  = $('editImageUrl').value.trim();

  if (newFile) {
    imageData = await fileToBase64(newFile);
  } else if (newUrl) {
    imageData = newUrl;
  }

  const products = loadStoredProducts();
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) { showToast('Product not found', 'error'); return; }

  const existing = products[idx];
  products[idx] = {
    ...existing,
    name:          title,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    price,
    measurements: {
      chest:    chest    || '—',
      length:   length   || '—',
      shoulder: shoulder || '—',
    },
    condition,
    isSold,
    tag:      tag || null,
    emoji:    CATEGORY_EMOJIS[category],
    gradient: CATEGORY_GRADIENTS[category],
    // Update image only if a new one was provided
    image: imageData !== null ? imageData : existing.image,
    updatedAt: new Date().toISOString(),
  };

  saveProducts(products);
  closeEditModal();
  refreshDashboard();
  showToast(`✅ "${title}" updated!`);
}

// ----------------------------------------------------------------
// DELETE PRODUCT
// ----------------------------------------------------------------
let pendingDeleteId = null;

function openDeleteModal(productId) {
  const products = loadStoredProducts();
  const product  = products.find(p => p.id === productId);
  if (!product) return;

  pendingDeleteId = productId;
  $('deleteProductName').textContent = product.name;
  $('deleteModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  pendingDeleteId = null;
  $('deleteModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function confirmDelete() {
  if (!pendingDeleteId) return;
  const products = loadStoredProducts().filter(p => p.id !== pendingDeleteId);
  saveProducts(products);
  closeDeleteModal();
  refreshDashboard();
  showToast('🗑️ Product deleted');
}

// ----------------------------------------------------------------
// TOGGLE SOLD
// ----------------------------------------------------------------
function toggleSold(productId) {
  const products = loadStoredProducts();
  const idx = products.findIndex(p => p.id === productId);
  if (idx === -1) return;

  products[idx].isSold = !products[idx].isSold;
  saveProducts(products);
  refreshDashboard();
  showToast(products[idx].isSold
    ? '🔴 Marked as Sold Out'
    : '✅ Marked as Available'
  );
}

// ----------------------------------------------------------------
// RENDER TABLE
// ----------------------------------------------------------------
function renderTable(search = '') {
  const tbody    = $('productsTableBody');
  const emptyEl  = $('emptyTable');
  const countEl  = $('inventoryCount');
  let products   = loadStoredProducts();

  if (search.trim()) {
    const q = search.toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(q));
  }

  countEl.textContent = `${products.length} product${products.length !== 1 ? 's' : ''} in store`;

  if (products.length === 0) {
    tbody.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';

  tbody.innerHTML = products.map(p => {
    const thumbHTML = p.image
      ? `<div class="table-thumb"><img src="${p.image}" alt="${p.name}" /></div>`
      : `<div class="table-thumb" style="background:${p.gradient}">${p.emoji}</div>`;

    const condPips = Array.from({ length: 5 }, (_, i) =>
      `<div class="cond-pip ${i < p.condition ? 'on' : ''}"></div>`
    ).join('');

    const statusBadge = p.isSold
      ? `<span class="status-badge sold">SOLD OUT</span>`
      : `<span class="status-badge available">AVAILABLE</span>`;

    const toggleTitle = p.isSold ? 'Mark as Available' : 'Mark as Sold Out';
    const toggleIcon  = p.isSold ? '🟢' : '🔴';

    return `
      <tr>
        <td>${thumbHTML}</td>
        <td>
          <div class="table-product-name">${p.name}</div>
          <div class="table-sku">#TNT-${String(p.id).slice(-6).toUpperCase()}</div>
        </td>
        <td><span class="cat-pill">${p.emoji} ${p.categoryLabel}</span></td>
        <td><span class="table-price">${formatINR(p.price)}</span></td>
        <td>
          <div class="cond-pips">${condPips}</div>
          <div style="font-size:0.62rem;color:var(--text-3);margin-top:3px">${CONDITION_LABELS[p.condition]}</div>
        </td>
        <td>${statusBadge}</td>
        <td>
          <div class="table-actions-cell">
            <button class="tbl-btn edit"        title="Edit"          onclick="openEditModal('${p.id}')">✏️</button>
            <button class="tbl-btn sold-toggle" title="${toggleTitle}" onclick="toggleSold('${p.id}')">${toggleIcon}</button>
            <button class="tbl-btn delete"      title="Delete"        onclick="openDeleteModal('${p.id}')">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ----------------------------------------------------------------
// FULL DASHBOARD REFRESH
// ----------------------------------------------------------------
function refreshDashboard() {
  refreshStats();
  renderTable($('tableSearch')?.value || '');
}

// ----------------------------------------------------------------
// COLLAPSE / EXPAND ADD FORM
// ----------------------------------------------------------------
function initFormCollapse() {
  const btn      = $('toggleFormBtn');
  const formWrap = $('addFormWrap');
  const iconEl   = $('toggleFormIcon');
  const textEl   = $('toggleFormText');
  let collapsed  = false;

  btn.addEventListener('click', () => {
    collapsed = !collapsed;
    formWrap.style.display = collapsed ? 'none' : 'block';
    textEl.textContent = collapsed ? 'Expand' : 'Collapse';
    iconEl.style.transform = collapsed ? 'rotate(180deg)' : 'rotate(0deg)';
  });
}

// ----------------------------------------------------------------
// LOGIN FORM
// ----------------------------------------------------------------
function initLogin() {
  const form  = $('loginForm');
  const errEl = $('loginError');

  // Toggle password visibility
  $('togglePwd').addEventListener('click', () => {
    const input   = $('loginPassword');
    const isPass  = input.type === 'password';
    input.type    = isPass ? 'text' : 'password';
    $('eyeShow').style.display = isPass ? 'none' : '';
    $('eyeHide').style.display = isPass ? '' : 'none';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email    = $('loginEmail').value.trim();
    const password = $('loginPassword').value;
    const btn      = $('loginBtn');
    const spinner  = $('loginSpinner');
    const btnText  = $('loginBtnText');

    // Loading state
    btn.disabled = true;
    btnText.classList.add('hidden');
    spinner.classList.remove('hidden');
    errEl.classList.remove('show');

    setTimeout(() => {
      if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        storeAuth(email);
        showDashboard();
      } else {
        errEl.textContent = 'Invalid email or password. Please try again.';
        errEl.classList.add('show');
        $('loginPassword').value = '';
        $('loginPassword').focus();
      }

      btn.disabled = false;
      btnText.classList.remove('hidden');
      spinner.classList.add('hidden');
    }, 700); // Small delay for UX
  });
}

// ----------------------------------------------------------------
// MAIN INIT
// ----------------------------------------------------------------
function init() {
  // Check auth on load
  if (isAuthenticated()) {
    showDashboard();
  } else {
    showLogin();
  }

  // Login
  initLogin();

  // Logout
  $('logoutBtn').addEventListener('click', () => {
    clearAuth();
    showLogin();
    showToast('Logged out successfully');
  });

  // Add product form
  $('addProductForm').addEventListener('submit', handleAddProduct);
  $('resetAddFormBtn').addEventListener('click', resetAddForm);

  // isSold toggle label update (add form)
  $('productIsSold').addEventListener('change', (e) => {
    $('addSoldLabel').textContent = e.target.checked
      ? 'Marked as Sold Out'
      : 'Available for Purchase';
  });

  // Image type radio toggle (add form)
  document.querySelectorAll('input[name="imageType"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      $('fileUploadWrap').classList.toggle('hidden', e.target.value !== 'file');
      $('urlUploadWrap').classList.toggle('hidden', e.target.value !== 'url');
      clearPreview();
    });
  });

  // File input preview (add form)
  $('productImageFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    showPreview(url, file.name);
  });

  // URL preview (add form)
  $('productImageUrl').addEventListener('blur', (e) => {
    const url = e.target.value.trim();
    if (url) showPreview(url, url.split('/').pop());
  });

  // Clear image (add form)
  $('clearImageBtn').addEventListener('click', clearPreview);

  // Table search
  let searchDebounce;
  $('tableSearch').addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => renderTable(e.target.value), 280);
  });

  // Edit modal
  $('editProductForm').addEventListener('submit', handleEditSubmit);
  $('cancelEditBtn').addEventListener('click',    closeEditModal);
  $('modalClose').addEventListener('click',       closeEditModal);
  $('modalBackdrop').addEventListener('click',    closeEditModal);

  // Edit isSold toggle
  $('editIsSold').addEventListener('change', (e) => {
    $('editSoldLabel').textContent = e.target.checked
      ? 'Marked as Sold Out'
      : 'Available for Purchase';
  });

  // Delete modal
  $('confirmDeleteBtn').addEventListener('click', confirmDelete);
  $('cancelDeleteBtn').addEventListener('click',  closeDeleteModal);
  $('deleteBackdrop').addEventListener('click',   closeDeleteModal);

  // ESC key closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('editModal').classList.contains('hidden'))   closeEditModal();
    if (!$('deleteModal').classList.contains('hidden')) closeDeleteModal();
  });

  // Form collapse
  initFormCollapse();
}

document.addEventListener('DOMContentLoaded', init);
