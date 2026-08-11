const $ = s => document.querySelector(s);

const STORAGE_PRODUCTS = 'teazziefashion_products_v2';
const STORAGE_SETTINGS = 'teazziefashion_settings_v2';

let activeCat = 'All';
let cart = [];
let currentProductIndex = null;
let editingProductIndex = null;

const money = n => Number(n) > 0
  ? new Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0}).format(Number(n))
  : 'Harga cek toko';

function cleanList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  return String(value || '').split(',').map(x => x.trim()).filter(Boolean);
}

function normalizeProduct(p) {
  return {
    name: p.name || 'Produk Baru',
    category: p.category || 'Dresses',
    price: Number(p.price) || 0,
    stock: Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0,
    image: p.image || '',
    description: p.description || '',
    types: cleanList(p.types || p.sizes),
    colors: cleanList(p.colors)
  };
}

function getProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_PRODUCTS));
    if (Array.isArray(saved)) return saved.map(normalizeProduct);
  } catch(e) {}
  return (window.PRODUCTS || []).map(normalizeProduct);
}

function saveProducts(list) {
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(list.map(normalizeProduct)));
}

function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_SETTINGS)) || {};
  } catch(e) { return {}; }
}

function saveSettingsData() {
  const settings = {
    tagline: $('#taglineInput').value.trim() || 'Elevate Your Style',
    wa: $('#waInput').value.replace(/\D/g, ''),
    instagram: $('#igInput').value.trim()
  };
  localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  applySettings();
}

function applySettings() {
  const s = getSettings();
  const tagline = s.tagline || 'Elevate Your Style';
  $('#sidebarTagline').textContent = tagline;
  $('#footerTagline').textContent = tagline;
  $('#heroTagline').innerHTML = tagline.includes(' ')
    ? tagline.split(/\s+/).slice(0,2).join('<br>') + (tagline.split(/\s+/).length > 2 ? '<br>' + tagline.split(/\s+/).slice(2).join(' ') : '')
    : tagline;
}

function getCategories() {
  const products = getProducts();
  return ['All', ...new Set(products.map(p => p.category).filter(Boolean))];
}

function renderNav() {
  const nav = $('#categoryNav');
  nav.innerHTML = getCategories().map(cat => `
    <button class="nav-item ${activeCat === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">
      ${cat === 'All' ? 'All Products' : escapeHtml(cat)}
    </button>`).join('');
  nav.querySelectorAll('.nav-item').forEach(b => b.onclick = () => {
    activeCat = b.dataset.cat;
    renderNav();
    render();
    $('#sidebar').classList.remove('open');
  });
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function render() {
  const products = getProducts();
  const list = activeCat === 'All' ? products : products.filter(p => p.category === activeCat);
  $('#currentCat').textContent = activeCat === 'All' ? 'All Products' : activeCat;
  $('#sectionTitle').textContent = activeCat === 'All' ? 'All Products' : activeCat;
  $('#count').textContent = `${list.length} items`;

  $('#grid').innerHTML = list.length ? list.map(p => {
    const i = products.indexOf(p);
    return `
      <article class="product" data-i="${i}">
        <div class="product-img">${p.image ? `<img src="${escapeHtml(p.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : '<div></div>'}</div>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category)}</div>
          <div class="product-name">${escapeHtml(p.name)}</div>
          <div class="product-price">${money(p.price)}</div>
          <div class="stock-badge">${p.stock > 0 ? `Stok ${p.stock}` : 'Stok habis'}</div>
        </div>
      </article>`;
  }).join('') : `<div class="empty">Belum ada produk di kategori ini.</div>`;

  document.querySelectorAll('.product').forEach(el =>
    el.onclick = () => openProduct(Number(el.dataset.i))
  );
}

function openProduct(index) {
  const products = getProducts();
  const p = products[index];
  if (!p) return;
  currentProductIndex = index;

  $('#modalImg').src = p.image || 'assets/banner.jpg';
  $('#modalName').textContent = p.name;
  $('#modalCat').textContent = p.category;
  $('#modalPrice').textContent = money(p.price);
  $('#modalStock').textContent = p.stock > 0 ? `Stok tersedia: ${p.stock}` : 'Stok habis';
  $('#modalDesc').textContent = p.description || 'Belum ada deskripsi produk.';
  $('#qtyInput').value = 1;
  $('#qtyInput').max = Math.max(1, p.stock);

  let html = '';
  if (p.types.length) {
    html += `<label class="variant-label">Tipe / Ukuran
      <select id="selectedType">${p.types.map((v,i)=>`<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('')}</select>
    </label>`;
  }
  if (p.colors.length) {
    html += `<label class="variant-label">Warna
      <select id="selectedColor">${p.colors.map(v=>`<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('')}</select>
    </label>`;
  }
  $('#variantBox').innerHTML = html;
  $('#addBtn').disabled = p.stock <= 0;
  $('#productModal').classList.remove('hidden');
}

function renderCart() {
  $('#cartItems').innerHTML = cart.length ? cart.map((item, i) => `
    <div class="cart-row">
      <img src="${escapeHtml(item.image || 'assets/banner.jpg')}" alt="">
      <div class="cart-row-info">
        <strong>${escapeHtml(item.name)}</strong>
        ${item.type ? `<div>Tipe: ${escapeHtml(item.type)}</div>` : ''}
        ${item.color ? `<div>Warna: ${escapeHtml(item.color)}</div>` : ''}
        <div>${item.qty} × ${money(item.price)}</div>
        <button class="small remove-btn" data-cart-index="${i}">Hapus</button>
      </div>
    </div>`).join('') : '<p class="small">Bag masih kosong.</p>';

  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.onclick = () => {
      cart.splice(Number(btn.dataset.cartIndex), 1);
      renderCart();
      updateCart();
    };
  });
}

function updateCart() {
  $('#cartCount').textContent = cart.reduce((sum, x) => sum + x.qty, 0);
}

function openCatalogEditor() {
  const s = getSettings();
  $('#taglineInput').value = s.tagline || 'Elevate Your Style';
  $('#waInput').value = s.wa || '';
  $('#igInput').value = s.instagram || '';
  renderAdminProducts();
  $('#editModal').classList.remove('hidden');
}

function renderAdminProducts() {
  const products = getProducts();
  const q = ($('#adminSearch')?.value || '').toLowerCase().trim();
  const filtered = products.map((p,i) => ({p,i}))
    .filter(x => !q || `${x.p.name} ${x.p.category}`.toLowerCase().includes(q));

  $('#adminCount').textContent = `${filtered.length} dari ${products.length} produk`;
  $('#adminProducts').innerHTML = filtered.length ? filtered.map(({p,i}) => `
    <div class="admin-product">
      <img src="${escapeHtml(p.image || 'assets/banner.jpg')}" alt="">
      <div class="admin-product-info">
        <strong>${escapeHtml(p.name)}</strong>
        <span>${escapeHtml(p.category)} · ${money(p.price)} · Stok ${p.stock}</span>
        <span class="variant-summary">
          ${p.types.length ? 'Tipe: ' + escapeHtml(p.types.join(', ')) : 'Tipe: -'}
          ${p.colors.length ? ' · Warna: ' + escapeHtml(p.colors.join(', ')) : ' · Warna: -'}
        </span>
      </div>
      <div class="admin-actions">
        <button class="outline-btn edit-product-btn" data-index="${i}">Edit</button>
        <button class="danger-btn delete-product-btn" data-index="${i}">Hapus</button>
      </div>
    </div>`).join('') : '<div class="empty">Produk tidak ditemukan.</div>';

  document.querySelectorAll('.edit-product-btn').forEach(b => b.onclick = () => openProductEditor(Number(b.dataset.index)));
  document.querySelectorAll('.delete-product-btn').forEach(b => b.onclick = () => deleteProduct(Number(b.dataset.index)));
}

function openProductEditor(index = null) {
  editingProductIndex = index;
  const p = index === null ? normalizeProduct({stock:0}) : getProducts()[index];
  $('#editorTitle').textContent = index === null ? 'Tambah Produk' : 'Edit Produk';
  $('#editorEyebrow').textContent = index === null ? 'NEW PRODUCT' : 'PRODUCT EDITOR';

  $('#pName').value = p.name || '';
  $('#pCategory').value = p.category || 'Dresses';
  if (!['Dresses','Clothing','Accessories','Other'].includes(p.category)) {
    const opt = document.createElement('option');
    opt.value = p.category; opt.textContent = p.category;
    $('#pCategory').appendChild(opt);
    $('#pCategory').value = p.category;
  }
  $('#pPrice').value = p.price || 0;
  $('#pStock').value = p.stock ?? 0;
  $('#pImage').value = p.image || '';
  $('#pDescription').value = p.description || '';
  $('#pTypes').value = p.types.join(', ');
  $('#pColors').value = p.colors.join(', ');
  $('#productEditorModal').classList.remove('hidden');
}

function saveProduct() {
  const name = $('#pName').value.trim();
  if (!name) return alert('Nama produk wajib diisi.');

  const products = getProducts();
  const p = normalizeProduct({
    name,
    category: $('#pCategory').value,
    price: Number($('#pPrice').value) || 0,
    stock: Number($('#pStock').value) || 0,
    image: $('#pImage').value.trim(),
    description: $('#pDescription').value.trim(),
    types: $('#pTypes').value,
    colors: $('#pColors').value
  });

  if (editingProductIndex === null) products.push(p);
  else products[editingProductIndex] = p;

  saveProducts(products);
  $('#productEditorModal').classList.add('hidden');
  renderNav();
  render();
  renderAdminProducts();
  alert(editingProductIndex === null ? 'Produk berhasil ditambahkan.' : 'Produk berhasil diperbarui.');
}

function deleteProduct(index) {
  const products = getProducts();
  if (!products[index]) return;
  if (!confirm(`Hapus produk "${products[index].name}"?`)) return;
  products.splice(index, 1);
  saveProducts(products);
  renderNav();
  render();
  renderAdminProducts();
}

function resetCatalog() {
  if (!confirm('Kembalikan katalog ke produk awal? Semua perubahan katalog di browser ini akan dihapus.')) return;
  localStorage.removeItem(STORAGE_PRODUCTS);
  renderNav();
  render();
  renderAdminProducts();
}

function checkout() {
  if (!cart.length) return alert('Bag masih kosong.');
  const wa = getSettings().wa || '';
  if (!wa) return alert('Tambahkan nomor WhatsApp melalui Edit Catalog terlebih dahulu.');

  const lines = cart.map(p => {
    const variants = [p.type && `Tipe: ${p.type}`, p.color && `Warna: ${p.color}`].filter(Boolean).join(', ');
    return `- ${p.name}${variants ? ` (${variants})` : ''} x${p.qty} — ${money(p.price * p.qty)}`;
  });
  const text = encodeURIComponent(`Halo Teazzie Fashion, saya mau order:\n${lines.join('\n')}`);
  location.href = `https://wa.me/${wa}?text=${text}`;
}

document.addEventListener('DOMContentLoaded', () => {
  applySettings();
  renderNav();
  render();
  updateCart();

  $('#newBtn').onclick = () => {
    activeCat = 'All';
    renderNav();
    render();
    window.scrollTo({top:0, behavior:'smooth'});
  };
  $('#shopBtn').onclick = () => $('#catalog').scrollIntoView({behavior:'smooth'});
  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#cartBtn').onclick = () => { renderCart(); $('#cartModal').classList.remove('hidden'); };
  $('#addBtn').onclick = () => {
    const products = getProducts();
    const p = products[currentProductIndex];
    if (!p || p.stock <= 0) return;
    const qty = Math.max(1, Math.min(Number($('#qtyInput').value) || 1, p.stock));
    const type = $('#selectedType')?.value || '';
    const color = $('#selectedColor')?.value || '';

    const existing = cart.find(x => x.productIndex === currentProductIndex && x.type === type && x.color === color);
    if (existing) existing.qty += qty;
    else cart.push({...p, productIndex: currentProductIndex, qty, type, color});

    updateCart();
    $('#productModal').classList.add('hidden');
    renderCart();
    $('#cartModal').classList.remove('hidden');
  };
  $('#checkoutBtn').onclick = checkout;
  $('#editBtn').onclick = openCatalogEditor;
  $('#addProductBtn').onclick = () => openProductEditor(null);
  $('#saveProductBtn').onclick = saveProduct;
  $('#saveSettings').onclick = () => { saveSettingsData(); alert('Pengaturan tersimpan di browser ini.'); };
  $('#resetCatalogBtn').onclick = resetCatalog;
  $('#adminSearch').oninput = renderAdminProducts;

  document.querySelectorAll('[data-close]').forEach(b =>
    b.onclick = () => b.closest('.modal').classList.add('hidden')
  );
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => {
    if (e.target === m) m.classList.add('hidden');
  }));
});
