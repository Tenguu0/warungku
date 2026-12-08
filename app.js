/* WarungKu — offline-first inventory & cashier for small Indonesian shops.
   Plain JavaScript, no frameworks, no external dependencies.
   All data lives in localStorage under STORAGE_KEY. */

'use strict';

var STORAGE_KEY = 'warungku_v1';
var EXPIRY_SOON_DAYS = 7;
var CATEGORIES = ['Minuman', 'Makanan', 'Sembako', 'Rokok & Lainnya'];

/* ---------------- State ---------------- */
var state = { products: [], sales: [] };
var cart = {}; /* productId -> qty */
var toastTimer = null;

/* ---------------- Helpers ---------------- */
function $(id) { return document.getElementById(id); }

function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
}

function fmtIDR(n) {
  n = Math.round(Number(n) || 0);
  return 'Rp ' + n.toLocaleString('id-ID');
}

function fmtNum(n) { return (Number(n) || 0).toLocaleString('id-ID'); }

function todayISO() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function addDaysISO(days) {
  var d = new Date();
  d.setDate(d.getDate() + days);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function parseISODate(s) {
  if (!s) return null;
  var parts = s.split('-');
  if (parts.length < 3) return null;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function daysUntil(dateStr) {
  var d = parseISODate(dateStr);
  if (!d) return null;
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d - today) / 86400000);
}

function fmtDateShort(isoDate) {
  var d = parseISODate(isoDate);
  if (!d) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtDateTime(isoTs) {
  var d = new Date(isoTs);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function showToast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
}

function downloadFile(filename, content, mime) {
  var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function csvCell(v) {
  var s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* ---------------- Seed data ---------------- */
function seedProducts() {
  /* Expiry dates are relative to the day demo data is loaded, so the
     "expiring soon" demo state always works. */
  var P = function (name, cat, buy, sell, stock, unit, minStock, expiryInDays) {
    return {
      id: uid('p'), name: name, category: cat,
      buyPrice: buy, sellPrice: sell, stock: stock, unit: unit,
      minStock: minStock, expiry: expiryInDays == null ? null : addDaysISO(expiryInDays)
    };
  };
  return [
    P('Kopi Kapal Api Sachet', 'Minuman', 900, 1500, 48, 'sachet', 10, 180),
    P('Teh Botol Sosro 450ml', 'Minuman', 3200, 5000, 24, 'bottle', 8, 60),
    P('Aqua 600ml', 'Minuman', 2800, 4000, 36, 'bottle', 10, 240),
    P('Kopi Good Day Sachet', 'Minuman', 1100, 2000, 8, 'sachet', 10, 150),
    P('Teh Melati Sachet', 'Minuman', 400, 1000, 60, 'sachet', 12, 365),
    P('Susu Kental Manis Frisian Flag', 'Minuman', 10500, 13500, 12, 'can', 4, 5),
    P('Sirup Marjan Cocopandan', 'Minuman', 14500, 18500, 6, 'bottle', 4, 4),
    P('Indomie Goreng', 'Makanan', 2900, 3500, 40, 'pack', 12, 120),
    P('Indomie Ayam Bawang', 'Makanan', 2900, 3500, 30, 'pack', 12, 120),
    P('Mie Sedaap Goreng', 'Makanan', 2800, 3500, 5, 'pack', 8, 6),
    P('Chiki Balls Keju', 'Makanan', 1800, 2500, 18, 'pack', 6, 90),
    P('Roti Aoka Coklat', 'Makanan', 1300, 2000, 15, 'pcs', 6, 3),
    P('Biskuit Roma Kelapa', 'Makanan', 7500, 9500, 9, 'pack', 5, 45),
    P('Gula Pasir 1kg', 'Sembako', 16500, 18500, 20, 'kg', 5, 365),
    P('Minyak Goreng Filma 1L', 'Sembako', 36500, 40000, 3, 'pouch', 4, 180),
    P('Beras Premium 5kg', 'Sembako', 58000, 65000, 7, 'pack', 3, 240),
    P('Telur Ayam 1kg', 'Sembako', 24000, 28000, 4, 'kg', 3, 2),
    P('Garam Dapur 500g', 'Sembako', 4500, 6000, 25, 'pack', 6, 365),
    P('Kecap Manis ABC 600ml', 'Sembako', 17500, 21000, 11, 'bottle', 4, 90),
    P('Rokok Surya 12', 'Rokok & Lainnya', 23500, 26000, 10, 'pack', 5, 365),
    P('Rokok Gudang Garam Filter 12', 'Rokok & Lainnya', 22000, 24500, 2, 'pack', 5, 365),
    P('Sabun Mandi Lifebuoy', 'Rokok & Lainnya', 3200, 4500, 14, 'pcs', 5, 365),
    P('Shampoo Sachet Clear', 'Rokok & Lainnya', 500, 1000, 50, 'sachet', 15, 365),
    P('Permen Kopiko (pack)', 'Rokok & Lainnya', 800, 1500, 22, 'pack', 8, 270)
  ];
}

function seedSales(products) {
  /* Historical demo sales for the last 7 days (including today).
     These are history only — they do not change current stock. */
  var sales = [];
  var fastMovers = products.filter(function (p) {
    return ['Indomie Goreng', 'Kopi Kapal Api Sachet', 'Aqua 600ml', 'Rokok Surya 12',
      'Teh Botol Sosro 450ml', 'Gula Pasir 1kg', 'Indomie Ayam Bawang',
      'Kopi Good Day Sachet', 'Minyak Goreng Filma 1L', 'Telur Ayam 1kg'].indexOf(p.name) !== -1;
  });
  if (!fastMovers.length) fastMovers = products.slice(0, 6);

  for (var dayBack = 6; dayBack >= 0; dayBack--) {
    var nTx = 3 + Math.floor(Math.random() * 5); /* 3–7 transactions/day */
    for (var t = 0; t < nTx; t++) {
      var d = new Date();
      d.setDate(d.getDate() - dayBack);
      d.setHours(7 + Math.floor(Math.random() * 13), Math.floor(Math.random() * 60), 0, 0);
      var nItems = 1 + Math.floor(Math.random() * 3);
      var items = [];
      var used = {};
      for (var i = 0; i < nItems; i++) {
        var p = fastMovers[Math.floor(Math.random() * fastMovers.length)];
        if (used[p.id]) continue;
        used[p.id] = true;
        var qty = 1 + Math.floor(Math.random() * 4);
        items.push({ productId: p.id, name: p.name, qty: qty, price: p.sellPrice, cost: p.buyPrice });
      }
      if (!items.length) continue;
      var total = items.reduce(function (s, it) { return s + it.qty * it.price; }, 0);
      var profit = items.reduce(function (s, it) { return s + it.qty * (it.price - it.cost); }, 0);
      sales.push({ id: uid('s'), date: d.toISOString(), items: items, total: total, profit: profit });
    }
  }
  sales.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  return sales;
}

function buildSeed() {
  var products = seedProducts();
  return { products: products, sales: seedSales(products) };
}

/* ---------------- Persistence ---------------- */
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('Could not save data — browser storage is full or unavailable.');
  }
}

function load() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    var data = JSON.parse(raw);
    if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales)) return false;
    state = data;
    return true;
  } catch (e) {
    return false;
  }
}

/* ---------------- Derived data ---------------- */
function getProduct(id) {
  for (var i = 0; i < state.products.length; i++) {
    if (state.products[i].id === id) return state.products[i];
  }
  return null;
}

function isLowStock(p) { return p.stock <= p.minStock; }

function isExpiringSoon(p) {
  var d = daysUntil(p.expiry);
  return d !== null && d <= EXPIRY_SOON_DAYS;
}

function marginPct(p) {
  if (!p.buyPrice) return p.sellPrice > 0 ? 100 : 0;
  return ((p.sellPrice - p.buyPrice) / p.buyPrice) * 100;
}

function salesOnDay(dateObj) {
  return state.sales.filter(function (s) { return isSameDay(new Date(s.date), dateObj); });
}

function salesInLastDays(n) {
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (n - 1));
  cutoff.setHours(0, 0, 0, 0);
  return state.sales.filter(function (s) { return new Date(s.date) >= cutoff; });
}

function lowStockProducts() { return state.products.filter(isLowStock); }
function expiringProducts() { return state.products.filter(isExpiringSoon); }
function alertCount() { return lowStockProducts().length + expiringProducts().length; }

/* ---------------- Navigation ---------------- */
function switchView(name) {
  document.querySelectorAll('.tab').forEach(function (t) {
    t.classList.toggle('active', t.dataset.view === name);
  });
  document.querySelectorAll('.view').forEach(function (v) {
    v.classList.toggle('active', v.id === 'view-' + name);
  });
  if (name === 'dashboard') renderDashboard();
  if (name === 'inventory') renderInventory();
  if (name === 'pos') renderPOS();
  if (name === 'sales') renderSales();
  if (name === 'reports') renderReports();
  if (name === 'alerts') renderAlerts();
  if (name === 'settings') renderSettings();
  window.scrollTo(0, 0);
  /* Deep-linkable tabs, e.g. index.html#pos */
  if (window.history && history.replaceState) {
    history.replaceState(null, '', '#' + name);
  }
}

/* ---------------- Dashboard ---------------- */
function renderDashboard() {
  var today = new Date();
  var todays = salesOnDay(today);
  var revenue = todays.reduce(function (s, x) { return s + x.total; }, 0);
  var profit = todays.reduce(function (s, x) { return s + x.profit; }, 0);
  var items = todays.reduce(function (s, x) {
    return s + x.items.reduce(function (a, it) { return a + it.qty; }, 0);
  }, 0);
  var low = lowStockProducts();
  var exp = expiringProducts();

  $('statRevenue').textContent = fmtIDR(revenue);
  $('statRevenueSub').textContent = todays.length + (todays.length === 1 ? ' transaction' : ' transactions');
  $('statProfit').textContent = fmtIDR(profit);
  $('statProfitSub').textContent = revenue > 0 ? 'margin ' + Math.round(profit / revenue * 100) + '%' : 'margin —';
  $('statItems').textContent = fmtNum(items);
  $('statLowStock').textContent = low.length;
  $('statLowStockSub').textContent = low.length ? low.map(function (p) { return p.name; }).slice(0, 2).join(', ') + (low.length > 2 ? '…' : '') : 'all stocked up';
  $('statExpiring').textContent = exp.length;
  $('statExpiringSub').textContent = exp.length ? exp.map(function (p) { return p.name; }).slice(0, 2).join(', ') + (exp.length > 2 ? '…' : '') : 'nothing expiring soon';

  drawSalesChart();
  renderTopSellers();
  renderRecentSales();
}

function drawSalesChart() {
  var canvas = $('salesChart');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  var days = [];
  for (var i = 6; i >= 0; i--) {
    var d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  var values = days.map(function (d) {
    return salesOnDay(d).reduce(function (s, x) { return s + x.total; }, 0);
  });
  var max = Math.max.apply(null, values.concat([1]));
  var padL = 64, padB = 28, padT = 14, padR = 10;
  var chartW = W - padL - padR, chartH = H - padT - padB;
  var slot = chartW / 7;
  var barW = Math.min(44, slot * 0.6);

  /* gridlines + y labels */
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.strokeStyle = '#e5e7eb';
  ctx.textAlign = 'right';
  for (var g = 0; g <= 4; g++) {
    var y = padT + chartH - (chartH * g / 4);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    var val = Math.round(max * g / 4 / 1000) * 1000;
    ctx.fillText('Rp ' + (val / 1000) + 'rb', padL - 8, y + 4);
  }

  /* bars */
  ctx.textAlign = 'center';
  days.forEach(function (d, idx) {
    var v = values[idx];
    var barH = max > 0 ? (v / max) * chartH : 0;
    var x = padL + slot * idx + (slot - barW) / 2;
    var y = padT + chartH - barH;
    ctx.fillStyle = isSameDay(d, new Date()) ? '#1e7d46' : '#93c5a8';
    if (barH > 0) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
      else ctx.rect(x, y, barW, barH);
      ctx.fill();
    }
    ctx.fillStyle = '#1f2937';
    ctx.fillText(fmtIDR(v), x + barW / 2, Math.max(y - 6, 12));
    ctx.fillStyle = '#6b7280';
    ctx.fillText(d.toLocaleDateString('en-GB', { weekday: 'short' }), x + barW / 2, H - 8);
  });

  var legend = $('chartLegend');
  if (legend) {
    legend.innerHTML = '<span><i class="legend-swatch"></i> Daily revenue (today highlighted)</span>' +
      '<span>' + days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' – ' +
      days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + '</span>';
  }
}

function renderTopSellers() {
  var totals = {};
  state.sales.forEach(function (s) {
    s.items.forEach(function (it) {
      if (!totals[it.productId]) totals[it.productId] = { name: it.name, qty: 0, revenue: 0 };
      totals[it.productId].qty += it.qty;
      totals[it.productId].revenue += it.qty * it.price;
    });
  });
  var arr = Object.keys(totals).map(function (k) { return totals[k]; });
  arr.sort(function (a, b) { return b.qty - a.qty; });
  var top = arr.slice(0, 5);
  var el = $('topSellers');
  if (!top.length) { el.innerHTML = '<li>No sales yet — record a sale in the Cashier.</li>'; return; }
  el.innerHTML = top.map(function (t) {
    return '<li><span>' + escapeHtml(t.name) + '</span><span class="qty">' + fmtNum(t.qty) + ' sold · ' + fmtIDR(t.revenue) + '</span></li>';
  }).join('');
}

function renderRecentSales() {
  var el = $('recentSales');
  var recent = state.sales.slice(0, 5);
  if (!recent.length) { el.innerHTML = '<p class="muted">No sales yet.</p>'; return; }
  el.innerHTML = recent.map(function (s) {
    var n = s.items.reduce(function (a, it) { return a + it.qty; }, 0);
    return '<div class="recent-row"><span>' + escapeHtml(s.items.map(function (it) { return it.qty + '× ' + it.name; }).join(', ')) +
      '</span><span><time>' + fmtDateTime(s.date) + '</time> · <strong>' + fmtIDR(s.total) + '</strong></span></div>';
  }).join('');
}

/* ---------------- Inventory ---------------- */
function fillCategorySelects() {
  ['invCategory', 'posCategory'].forEach(function (id) {
    var sel = $(id);
    var cur = sel.value;
    sel.innerHTML = '<option value="">All categories</option>' +
      CATEGORIES.map(function (c) { return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'; }).join('');
    if (CATEGORIES.indexOf(cur) !== -1) sel.value = cur;
  });
}

function productStatusTags(p) {
  var tags = '';
  if (isLowStock(p)) tags += '<span class="tag tag-low">Low stock</span>';
  var d = daysUntil(p.expiry);
  if (d !== null && d < 0) tags += '<span class="tag tag-expired">Expired</span>';
  else if (d !== null && d <= EXPIRY_SOON_DAYS) tags += '<span class="tag tag-exp">Expiring in ' + d + 'd</span>';
  if (!tags) tags = '<span class="tag tag-ok">OK</span>';
  return tags;
}

function renderInventory() {
  var q = ($('invSearch').value || '').toLowerCase();
  var cat = $('invCategory').value;
  var rows = state.products.filter(function (p) {
    var matchQ = !q || p.name.toLowerCase().indexOf(q) !== -1;
    var matchC = !cat || p.category === cat;
    return matchQ && matchC;
  });
  rows.sort(function (a, b) { return a.name.localeCompare(b.name); });
  $('invBody').innerHTML = rows.map(function (p) {
    var m = marginPct(p);
    var expTxt = p.expiry ? fmtDateShort(p.expiry) : '—';
    var d = daysUntil(p.expiry);
    if (d !== null && d < 0) expTxt += ' (expired)';
    return '<tr>' +
      '<td><strong>' + escapeHtml(p.name) + '</strong></td>' +
      '<td>' + escapeHtml(p.category) + '</td>' +
      '<td class="num">' + fmtIDR(p.buyPrice) + '</td>' +
      '<td class="num">' + fmtIDR(p.sellPrice) + '</td>' +
      '<td class="num ' + (m >= 0 ? 'margin-pos' : 'margin-neg') + '">' + Math.round(m) + '%</td>' +
      '<td class="num">' + fmtNum(p.stock) + ' <small class="muted">/ min ' + fmtNum(p.minStock) + '</small></td>' +
      '<td>' + escapeHtml(p.unit) + '</td>' +
      '<td>' + expTxt + '</td>' +
      '<td>' + productStatusTags(p) + '</td>' +
      '<td><span class="row-actions"><button class="btn btn-sm" data-edit="' + p.id + '" type="button">Edit</button>' +
      '<button class="btn btn-sm btn-danger" data-del="' + p.id + '" type="button">Delete</button></span></td>' +
      '</tr>';
  }).join('');
  $('invEmpty').classList.toggle('hidden', rows.length > 0);

  document.querySelectorAll('[data-edit]').forEach(function (btn) {
    btn.addEventListener('click', function () { openProductForm(getProduct(btn.dataset.edit)); });
  });
  document.querySelectorAll('[data-del]').forEach(function (btn) {
    btn.addEventListener('click', function () { deleteProduct(btn.dataset.del); });
  });
}

function openProductForm(p) {
  $('productFormPanel').classList.remove('hidden');
  $('productFormTitle').textContent = p ? 'Edit Product' : 'Add Product';
  $('pfId').value = p ? p.id : '';
  $('pfName').value = p ? p.name : '';
  $('pfCategory').value = p ? p.category : 'Minuman';
  $('pfBuy').value = p ? p.buyPrice : '';
  $('pfSell').value = p ? p.sellPrice : '';
  $('pfStock').value = p ? p.stock : '';
  $('pfUnit').value = p ? p.unit : 'pcs';
  $('pfExpiry').value = p && p.expiry ? p.expiry : '';
  $('pfMinStock').value = p ? p.minStock : 5;
  $('productFormPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('pfName').focus();
}

function closeProductForm() {
  $('productFormPanel').classList.add('hidden');
  $('productForm').reset();
}

function saveProductForm(e) {
  e.preventDefault();
  var name = $('pfName').value.trim();
  var buy = Math.max(0, Math.floor(Number($('pfBuy').value)));
  var sell = Math.max(0, Math.floor(Number($('pfSell').value)));
  var stock = Math.max(0, Math.floor(Number($('pfStock').value)));
  var minStock = Math.max(0, Math.floor(Number($('pfMinStock').value) || 0));
  if (!name) { showToast('Product name is required.'); return; }
  if (sell < buy) {
    if (!window.confirm('Sell price is below buy price — this product loses money. Save anyway?')) return;
  }
  var id = $('pfId').value;
  if (id) {
    var p = getProduct(id);
    if (!p) { showToast('Product not found.'); return; }
    p.name = name; p.category = $('pfCategory').value;
    p.buyPrice = buy; p.sellPrice = sell; p.stock = stock;
    p.unit = $('pfUnit').value.trim() || 'pcs';
    p.expiry = $('pfExpiry').value || null; p.minStock = minStock;
    showToast('Product updated.');
  } else {
    state.products.push({
      id: uid('p'), name: name, category: $('pfCategory').value,
      buyPrice: buy, sellPrice: sell, stock: stock,
      unit: $('pfUnit').value.trim() || 'pcs',
      expiry: $('pfExpiry').value || null, minStock: minStock
    });
    showToast('Product added.');
  }
  save();
  closeProductForm();
  renderAll();
}

function deleteProduct(id) {
  var p = getProduct(id);
  if (!p) return;
  var inSales = state.sales.some(function (s) {
    return s.items.some(function (it) { return it.productId === id; });
  });
  var msg = 'Delete "' + p.name + '"? This cannot be undone.' +
    (inSales ? '\n\nNote: past sales keep the product name in their records.' : '');
  if (!window.confirm(msg)) return;
  state.products = state.products.filter(function (x) { return x.id !== id; });
  delete cart[id];
  save();
  showToast('Product deleted.');
  renderAll();
}

/* ---------------- Cashier (POS) ---------------- */
function renderPOS() {
  var q = ($('posSearch').value || '').toLowerCase();
  var cat = $('posCategory').value;
  var grid = $('posGrid');
  var list = state.products.filter(function (p) {
    var matchQ = !q || p.name.toLowerCase().indexOf(q) !== -1;
    var matchC = !cat || p.category === cat;
    return matchQ && matchC;
  });
  list.sort(function (a, b) { return a.name.localeCompare(b.name); });
  if (!list.length) {
    grid.innerHTML = '<p class="muted">No products found.</p>';
  } else {
    grid.innerHTML = list.map(function (p) {
      var inCart = cart[p.id] || 0;
      var available = p.stock - inCart;
      var disabled = available <= 0 ? ' disabled' : '';
      var stockTxt = available <= 0 ? 'Out of stock' :
        (p.stock <= p.minStock ? 'Only ' + fmtNum(available) + ' left (low)' : fmtNum(available) + ' ' + escapeHtml(p.unit) + ' left');
      return '<button class="pos-card" data-add="' + p.id + '" type="button"' + disabled + '>' +
        '<span class="pos-name">' + escapeHtml(p.name) + '</span>' +
        '<span class="pos-price">' + fmtIDR(p.sellPrice) + '</span>' +
        '<span class="pos-stock' + (available <= 0 ? ' out' : '') + '">' + stockTxt + '</span>' +
        '</button>';
    }).join('');
  }
  document.querySelectorAll('[data-add]').forEach(function (btn) {
    btn.addEventListener('click', function () { addToCart(btn.dataset.add); });
  });
  renderCart();
}

function setPosMessage(msg, kind) {
  var el = $('posMessage');
  el.textContent = msg || '';
  el.className = 'pos-message' + (kind ? ' ' + kind : '');
}

function addToCart(id) {
  var p = getProduct(id);
  if (!p) return;
  var inCart = cart[id] || 0;
  if (inCart + 1 > p.stock) {
    setPosMessage('Cannot add "' + p.name + '" — only ' + p.stock + ' in stock.', 'error');
    return;
  }
  cart[id] = inCart + 1;
  setPosMessage('');
  renderPOS();
}

function changeCartQty(id, delta) {
  var p = getProduct(id);
  if (!p) { delete cart[id]; renderPOS(); return; }
  var qty = (cart[id] || 0) + delta;
  if (qty <= 0) { delete cart[id]; }
  else if (qty > p.stock) {
    setPosMessage('Cannot sell more than the ' + p.stock + ' in stock for "' + p.name + '".', 'error');
    return;
  } else { cart[id] = qty; }
  setPosMessage('');
  renderPOS();
}

function removeFromCart(id) {
  delete cart[id];
  renderPOS();
}

function cartTotals() {
  var count = 0, total = 0, profit = 0;
  Object.keys(cart).forEach(function (id) {
    var p = getProduct(id);
    if (!p) return;
    var qty = cart[id];
    count += qty;
    total += qty * p.sellPrice;
    profit += qty * (p.sellPrice - p.buyPrice);
  });
  return { count: count, total: total, profit: profit };
}

function renderCart() {
  var box = $('cartItems');
  var ids = Object.keys(cart).filter(function (id) { return cart[id] > 0 && getProduct(id); });
  if (!ids.length) {
    box.innerHTML = '<p class="cart-empty">Cart is empty. Tap a product to add it.</p>';
  } else {
    box.innerHTML = ids.map(function (id) {
      var p = getProduct(id);
      var qty = cart[id];
      return '<div class="cart-line">' +
        '<span class="cl-name">' + escapeHtml(p.name) + '<small>' + fmtIDR(p.sellPrice) + ' each</small></span>' +
        '<button class="qty-btn" data-dec="' + id + '" type="button" aria-label="Decrease quantity">−</button>' +
        '<span class="cl-qty">' + qty + '</span>' +
        '<button class="qty-btn" data-inc="' + id + '" type="button" aria-label="Increase quantity">+</button>' +
        '<span class="cl-total">' + fmtIDR(qty * p.sellPrice) + '</span>' +
        '<button class="cl-remove" data-rm="' + id + '" type="button" aria-label="Remove from cart">✕</button>' +
        '</div>';
    }).join('');
  }
  document.querySelectorAll('[data-inc]').forEach(function (b) {
    b.addEventListener('click', function () { changeCartQty(b.dataset.inc, 1); });
  });
  document.querySelectorAll('[data-dec]').forEach(function (b) {
    b.addEventListener('click', function () { changeCartQty(b.dataset.dec, -1); });
  });
  document.querySelectorAll('[data-rm]').forEach(function (b) {
    b.addEventListener('click', function () { removeFromCart(b.dataset.rm); });
  });
  var t = cartTotals();
  $('cartCount').textContent = t.count;
  $('cartTotal').textContent = fmtIDR(t.total);
  $('cartProfit').textContent = fmtIDR(t.profit);
}

function recordSale() {
  var ids = Object.keys(cart).filter(function (id) { return cart[id] > 0; });
  if (!ids.length) { setPosMessage('Cart is empty — add a product first.', 'error'); return; }
  /* Re-validate stock at the moment of sale (stock may have changed). */
  for (var i = 0; i < ids.length; i++) {
    var p = getProduct(ids[i]);
    if (!p) { setPosMessage('A product in the cart no longer exists. Please clear the cart.', 'error'); return; }
    if (cart[ids[i]] > p.stock) {
      setPosMessage('Not enough stock for "' + p.name + '" — only ' + p.stock + ' left.', 'error');
      return;
    }
  }
  var items = ids.map(function (id) {
    var p = getProduct(id);
    return { productId: id, name: p.name, qty: cart[id], price: p.sellPrice, cost: p.buyPrice };
  });
  var total = items.reduce(function (s, it) { return s + it.qty * it.price; }, 0);
  var profit = items.reduce(function (s, it) { return s + it.qty * (it.price - it.cost); }, 0);
  items.forEach(function (it) { getProduct(it.productId).stock -= it.qty; });
  state.sales.unshift({ id: uid('s'), date: new Date().toISOString(), items: items, total: total, profit: profit });
  cart = {};
  save();
  setPosMessage('Sale recorded: ' + fmtIDR(total) + ' (profit ' + fmtIDR(profit) + ').', 'success');
  showToast('Sale recorded — ' + fmtIDR(total));
  renderAll();
}

function clearCart() {
  cart = {};
  setPosMessage('');
  renderPOS();
}

/* ---------------- Sales history ---------------- */
function renderSales() {
  var filter = $('salesDateFilter').value;
  var list = state.sales.slice();
  var now = new Date();
  if (filter === 'today') list = list.filter(function (s) { return isSameDay(new Date(s.date), now); });
  else if (filter === '7days') {
    var c7 = new Date(); c7.setDate(c7.getDate() - 6); c7.setHours(0, 0, 0, 0);
    list = list.filter(function (s) { return new Date(s.date) >= c7; });
  } else if (filter === '30days') {
    var c30 = new Date(); c30.setDate(c30.getDate() - 29); c30.setHours(0, 0, 0, 0);
    list = list.filter(function (s) { return new Date(s.date) >= c30; });
  }
  var el = $('salesList');
  $('salesEmpty').classList.toggle('hidden', list.length > 0);
  el.innerHTML = list.map(function (s) {
    var n = s.items.reduce(function (a, it) { return a + it.qty; }, 0);
    return '<div class="sale-card">' +
      '<div class="sale-head"><time>' + fmtDateTime(s.date) + '</time>' +
      '<span class="sale-total">' + fmtIDR(s.total) + '</span></div>' +
      '<p class="sale-items">' + escapeHtml(s.items.map(function (it) { return it.qty + '× ' + it.name + ' (' + fmtIDR(it.price) + ')'; }).join(', ')) + '</p>' +
      '<p class="sale-meta">' + n + ' item' + (n === 1 ? '' : 's') + ' · Profit ' + fmtIDR(s.profit) + '</p>' +
      '<div class="sale-actions"><button class="btn btn-sm btn-danger" data-delsale="' + s.id + '" type="button">Delete sale (restore stock)</button></div>' +
      '</div>';
  }).join('');
  document.querySelectorAll('[data-delsale]').forEach(function (btn) {
    btn.addEventListener('click', function () { deleteSale(btn.dataset.delsale); });
  });
}

function deleteSale(id) {
  var idx = -1;
  for (var i = 0; i < state.sales.length; i++) {
    if (state.sales[i].id === id) { idx = i; break; }
  }
  if (idx === -1) return;
  if (!window.confirm('Delete this sale? The sold items will be returned to stock.')) return;
  var sale = state.sales[idx];
  sale.items.forEach(function (it) {
    var p = getProduct(it.productId);
    if (p) p.stock += it.qty; /* product may have been deleted — then nothing to restore */
  });
  state.sales.splice(idx, 1);
  save();
  showToast('Sale deleted — stock restored.');
  renderAll();
}

/* ---------------- Reports ---------------- */
function renderReports() {
  var totals = {};
  state.sales.forEach(function (s) {
    s.items.forEach(function (it) {
      if (!totals[it.productId]) totals[it.productId] = { name: it.name, qty: 0, revenue: 0, profit: 0 };
      totals[it.productId].qty += it.qty;
      totals[it.productId].revenue += it.qty * it.price;
      totals[it.productId].profit += it.qty * (it.price - it.cost);
    });
  });
  var arr = Object.keys(totals).map(function (k) { return totals[k]; });
  arr.sort(function (a, b) { return b.revenue - a.revenue; });
  $('reportProductBody').innerHTML = arr.length ? arr.map(function (t) {
    var p = getProduct(Object.keys(totals).find(function (k) { return totals[k] === t; }));
    return '<tr><td>' + escapeHtml(t.name) + '</td><td class="num">' + fmtNum(t.qty) + '</td>' +
      '<td class="num">' + fmtIDR(t.revenue) + '</td><td class="num">' + fmtIDR(t.profit) + '</td>' +
      '<td class="num">' + (p ? fmtNum(p.stock) : '—') + '</td></tr>';
  }).join('') : '<tr><td colspan="5" class="muted">No sales yet.</td></tr>';

  var dayRows = [];
  for (var i = 13; i >= 0; i--) {
    var d = new Date();
    d.setDate(d.getDate() - i);
    var daySales = salesOnDay(d);
    var rev = daySales.reduce(function (s, x) { return s + x.total; }, 0);
    var prof = daySales.reduce(function (s, x) { return s + x.profit; }, 0);
    var items = daySales.reduce(function (s, x) {
      return s + x.items.reduce(function (a, it) { return a + it.qty; }, 0);
    }, 0);
    dayRows.push({ date: d, tx: daySales.length, items: items, revenue: rev, profit: prof });
  }
  $('reportDayBody').innerHTML = dayRows.map(function (r) {
    return '<tr><td>' + fmtDateShort(r.date.getFullYear() + '-' + String(r.date.getMonth() + 1).padStart(2, '0') + '-' + String(r.date.getDate()).padStart(2, '0')) + '</td>' +
      '<td class="num">' + r.tx + '</td><td class="num">' + fmtNum(r.items) + '</td>' +
      '<td class="num">' + fmtIDR(r.revenue) + '</td><td class="num">' + fmtIDR(r.profit) + '</td></tr>';
  }).join('');
}

/* ---------------- Alerts ---------------- */
function renderAlerts() {
  var low = lowStockProducts();
  var exp = expiringProducts();
  var lowEl = $('alertsLow');
  var expEl = $('alertsExp');
  lowEl.innerHTML = low.length ? low.map(function (p) {
    return '<div class="alert-item"><span><strong>' + escapeHtml(p.name) + '</strong> — ' + fmtNum(p.stock) + ' ' + escapeHtml(p.unit) + ' left</span>' +
      '<span class="ai-detail">minimum ' + fmtNum(p.minStock) + ' · reorder soon</span></div>';
  }).join('') : '<p class="muted">No low-stock products.</p>';
  expEl.innerHTML = exp.length ? exp.map(function (p) {
    var d = daysUntil(p.expiry);
    var txt = d < 0 ? 'expired ' + Math.abs(d) + ' day' + (Math.abs(d) === 1 ? '' : 's') + ' ago' :
      d === 0 ? 'expires today' : 'expires in ' + d + ' day' + (d === 1 ? '' : 's');
    return '<div class="alert-item exp"><span><strong>' + escapeHtml(p.name) + '</strong> — ' + fmtNum(p.stock) + ' ' + escapeHtml(p.unit) + ' in stock</span>' +
      '<span class="ai-detail">' + txt + ' (' + fmtDateShort(p.expiry) + ')</span></div>';
  }).join('') : '<p class="muted">Nothing expiring within 7 days.</p>';
  $('alertsEmpty').classList.toggle('hidden', low.length > 0 || exp.length > 0);
  updateAlertBadges();
}

function updateAlertBadges() {
  var n = alertCount();
  $('alertCountTop').textContent = n;
  $('alertCountTab').textContent = n;
  $('alertCountTop').style.display = n ? '' : 'none';
  $('alertCountTab').style.display = n ? '' : 'none';
}

/* ---------------- Exports ---------------- */
function exportInventoryCSV() {
  var lines = [['Product', 'Category', 'Buy price (IDR)', 'Sell price (IDR)', 'Margin %', 'Stock', 'Unit', 'Min stock', 'Expiry date'].map(csvCell).join(',')];
  state.products.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (p) {
    lines.push([p.name, p.category, p.buyPrice, p.sellPrice, Math.round(marginPct(p)), p.stock, p.unit, p.minStock, p.expiry || ''].map(csvCell).join(','));
  });
  downloadFile('warungku-inventory-' + todayISO() + '.csv', lines.join('\n'), 'text/csv;charset=utf-8');
  showToast('Inventory CSV downloaded.');
}

function exportSalesCSV() {
  var lines = [['Sale ID', 'Date', 'Product', 'Quantity', 'Unit price (IDR)', 'Line total (IDR)', 'Line profit (IDR)'].map(csvCell).join(',')];
  state.sales.slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); }).forEach(function (s) {
    s.items.forEach(function (it) {
      lines.push([s.id, s.date, it.name, it.qty, it.price, it.qty * it.price, it.qty * (it.price - it.cost)].map(csvCell).join(','));
    });
  });
  downloadFile('warungku-sales-' + todayISO() + '.csv', lines.join('\n'), 'text/csv;charset=utf-8');
  showToast('Sales CSV downloaded.');
}

function exportJSON() {
  downloadFile('warungku-backup-' + todayISO() + '.json',
    JSON.stringify({ app: 'WarungKu', version: 1, exportedAt: new Date().toISOString(), products: state.products, sales: state.sales }, null, 2),
    'application/json;charset=utf-8');
  showToast('Backup JSON downloaded.');
}

function importJSONFile(file) {
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales)) {
        throw new Error('bad format');
      }
      var okP = data.products.every(function (p) { return p && typeof p.name === 'string' && typeof p.sellPrice === 'number'; });
      var okS = data.sales.every(function (s) { return s && typeof s.date === 'string' && Array.isArray(s.items); });
      if (!okP || !okS) throw new Error('bad format');
      if (!window.confirm('Replace all current data with this backup (' + data.products.length + ' products, ' + data.sales.length + ' sales)?')) return;
      state = { products: data.products, sales: data.sales };
      cart = {};
      save();
      renderAll();
      $('settingsMessage').textContent = 'Backup imported: ' + data.products.length + ' products, ' + data.sales.length + ' sales.';
      $('settingsMessage').className = 'pos-message success';
      showToast('Backup imported.');
    } catch (e) {
      $('settingsMessage').textContent = 'Import failed — that file is not a valid WarungKu backup.';
      $('settingsMessage').className = 'pos-message error';
    }
  };
  reader.readAsText(file);
}

/* ---------------- Settings / data ---------------- */
function renderSettings() {
  var totalStockValue = state.products.reduce(function (s, p) { return s + p.stock * p.buyPrice; }, 0);
  $('dataStats').textContent = state.products.length + ' products · ' + state.sales.length + ' recorded sales · ' +
    'stock value (at cost) ' + fmtIDR(totalStockValue) + '.';
}

function loadDemoData() {
  state = buildSeed();
  cart = {};
  save();
  renderAll();
  showToast('Demo data loaded.');
}

function resetDemoData() {
  if (!window.confirm('Reset everything back to the original demo data? Your current products and sales will be replaced.')) return;
  loadDemoData();
  $('settingsMessage').textContent = 'Demo data reset.';
  $('settingsMessage').className = 'pos-message success';
}

function clearAllData() {
  if (!window.confirm('Delete ALL products and sales? This cannot be undone.')) return;
  state = { products: [], sales: [] };
  cart = {};
  save();
  renderAll();
  showToast('All data cleared. Use "Load Demo Data" to start again.');
}

/* ---------------- Render all / init ---------------- */
function renderAll() {
  fillCategorySelects();
  renderDashboard();
  renderInventory();
  renderPOS();
  renderSales();
  renderReports();
  renderAlerts();
  renderSettings();
  updateAlertBadges();
}

function init() {
  var hadData = load();
  if (!hadData) {
    state = buildSeed();
    save();
  }
  var d = new Date();
  $('todayLabel').textContent = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { switchView(t.dataset.view); });
  });
  $('btnAlertsTop').addEventListener('click', function () { switchView('alerts'); });

  $('invSearch').addEventListener('input', renderInventory);
  $('invCategory').addEventListener('change', renderInventory);
  $('posSearch').addEventListener('input', renderPOS);
  $('posCategory').addEventListener('change', renderPOS);
  $('salesDateFilter').addEventListener('change', renderSales);

  $('btnAddProduct').addEventListener('click', function () { openProductForm(null); });
  $('pfCancel').addEventListener('click', closeProductForm);
  $('productForm').addEventListener('submit', saveProductForm);

  $('btnRecordSale').addEventListener('click', recordSale);
  $('btnClearCart').addEventListener('click', clearCart);

  $('btnExportSalesCsv').addEventListener('click', exportSalesCSV);
  $('btnExportInvCsv').addEventListener('click', exportInventoryCSV);
  $('btnExportJson').addEventListener('click', exportJSON);
  $('importJson').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) importJSONFile(e.target.files[0]);
    e.target.value = '';
  });

  $('btnLoadDemo').addEventListener('click', loadDemoData);
  $('btnResetDemo').addEventListener('click', resetDemoData);
  $('btnClearAll').addEventListener('click', clearAllData);

  renderAll();

  /* Open a deep-linked tab if present, e.g. index.html#pos */
  var hashView = (location.hash || '').replace('#', '');
  if (['dashboard', 'inventory', 'pos', 'sales', 'reports', 'alerts', 'settings'].indexOf(hashView) !== -1) {
    switchView(hashView);
  }
}

document.addEventListener('DOMContentLoaded', init);
