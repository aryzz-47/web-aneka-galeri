(function () {
  'use strict';

  const D = window.AGData;
  if (!D) {
    console.error('AGData tidak ditemukan. Pastikan js/data.js dimuat sebelum js/admin.js.');
    return;
  }

  const AUTH_KEY = 'ag_admin_auth';
  const state = {
    products: [],
    orders: [],
    tab: 'orders',
    orderFilter: 'all',
    editingProductId: null,
    confirmAction: null,
    activeModal: null,
    lastFocus: null,
    isSavingProduct: false
  };

  const els = {};
  let clockTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function cacheEls() {
    [
      'loginScreen', 'loginCard', 'loginForm', 'pinInput', 'loginError', 'adminApp', 'logoutBtn',
      'adminToday', 'adminStoreStatus', 'adminStoreStatusLabel', 'statTotalOrders', 'statPending',
      'statCompleted', 'statRevenue', 'tabOrders', 'tabProducts', 'ordersPanel', 'productsPanel',
      'orderFilterTabs', 'ordersList', 'ordersEmpty', 'productAdminSummary', 'addProductBtn',
      'productsList', 'productModal', 'productModalClose', 'productForm', 'productId', 'productName',
      'productCategory', 'productUnit', 'productPrice', 'productStock', 'productDescription',
      'productImage', 'productImagePreview', 'productFormError', 'productCancelBtn', 'productSaveBtn',
      'confirmModal', 'confirmIcon', 'confirmTitle', 'confirmMessage', 'confirmOkBtn',
      'confirmCancelBtn', 'toastStack'
    ].forEach(function (id) {
      els[id] = $(id);
    });
  }

  function init() {
    cacheEls();
    bindEvents();
    populateCategoryOptions();
    updateClock();

    if (clockTimer) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(updateClock, 30000);

    if (isAuthed()) {
      showApp();
    } else {
      showLogin();
    }
  }

  function isAuthed() {
    try {
      return sessionStorage.getItem(AUTH_KEY) === '1';
    } catch (error) {
      return false;
    }
  }

  function setAuthed(value) {
    try {
      if (value) sessionStorage.setItem(AUTH_KEY, '1');
      else sessionStorage.removeItem(AUTH_KEY);
    } catch (error) {
      // sessionStorage bisa diblokir; login tetap berfungsi selama halaman terbuka.
    }
  }

  function showLogin() {
    if (els.adminApp) els.adminApp.classList.add('hidden');
    if (els.loginScreen) els.loginScreen.classList.remove('hidden');
    if (els.loginError) els.loginError.textContent = '';
    if (els.pinInput) {
      els.pinInput.value = '';
      window.setTimeout(function () { els.pinInput.focus({ preventScroll: true }); }, 60);
    }
  }

  function showApp() {
    if (els.loginScreen) els.loginScreen.classList.add('hidden');
    if (els.adminApp) els.adminApp.classList.remove('hidden');
    refreshData();
    renderAll();
  }

  function refreshData() {
    state.products = D.getProducts();
    state.orders = D.getOrders();
  }

  function bindEvents() {
    if (els.loginForm) {
      els.loginForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const pin = els.pinInput ? els.pinInput.value.trim() : '';
        if (pin === D.getAdminPin()) {
          setAuthed(true);
          if (els.loginError) els.loginError.textContent = '';
          showApp();
          return;
        }
        if (els.loginError) els.loginError.textContent = 'PIN salah. Coba lagi.';
        if (els.loginCard) {
          els.loginCard.classList.remove('is-shaking');
          void els.loginCard.offsetWidth;
          els.loginCard.classList.add('is-shaking');
        }
        if (els.pinInput) {
          els.pinInput.value = '';
          els.pinInput.focus({ preventScroll: true });
        }
      });
    }

    if (els.pinInput) {
      els.pinInput.addEventListener('input', function () {
        if (els.loginError) els.loginError.textContent = '';
      });
    }

    if (els.logoutBtn) {
      els.logoutBtn.addEventListener('click', function () {
        setAuthed(false);
        closeAllModals();
        showLogin();
        toast('Berhasil keluar dari dashboard.', 'success', 1800);
      });
    }

    [els.tabOrders, els.tabProducts].forEach(function (button) {
      if (!button) return;
      button.addEventListener('click', function () {
        switchTab(button.getAttribute('data-tab'));
      });
    });

    if (els.orderFilterTabs) {
      els.orderFilterTabs.addEventListener('click', function (event) {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        state.orderFilter = button.getAttribute('data-filter') || 'all';
        renderOrderFilters();
        renderOrders();
      });
    }

    if (els.ordersList) {
      els.ordersList.addEventListener('click', function (event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const action = button.getAttribute('data-action');
        const id = button.getAttribute('data-id');
        if (action === 'advance') advanceOrder(id);
        if (action === 'cancel') openCancelConfirm(id);
        if (action === 'wa') contactCustomer(id);
      });
    }

    if (els.addProductBtn) els.addProductBtn.addEventListener('click', function () { openProductModal(null); });
    if (els.productModalClose) els.productModalClose.addEventListener('click', function () { closeModal('product'); });
    if (els.productCancelBtn) els.productCancelBtn.addEventListener('click', function () { closeModal('product'); });
    if (els.confirmCancelBtn) els.confirmCancelBtn.addEventListener('click', function () {
      state.confirmAction = null;
      closeModal('confirm');
    });
    if (els.confirmOkBtn) {
      els.confirmOkBtn.addEventListener('click', function () {
        const action = state.confirmAction;
        state.confirmAction = null;
        closeModal('confirm');
        if (action && action.type === 'cancel') cancelOrder(action.orderId);
      });
    }

    if (els.productsList) {
      els.productsList.addEventListener('click', function (event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const action = button.getAttribute('data-action');
        const id = button.getAttribute('data-id');
        if (action === 'edit-product') openProductModal(id);
        if (action === 'stock-inc') adjustStock(id, 1);
        if (action === 'stock-dec') adjustStock(id, -1);
      });
    }

    if (els.productForm) els.productForm.addEventListener('submit', handleProductSubmit);
    if (els.productImage) {
      els.productImage.addEventListener('input', updateProductImagePreview);
    }

    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        const target = el.getAttribute('data-close');
        if (target === 'product') closeModal('product');
        if (target === 'confirm') {
          state.confirmAction = null;
          closeModal('confirm');
        }
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (els.confirmModal && els.confirmModal.classList.contains('open')) {
        state.confirmAction = null;
        closeModal('confirm');
        return;
      }
      if (els.productModal && els.productModal.classList.contains('open')) closeModal('product');
    });

    window.addEventListener('storage', function (event) {
      if (!event || !event.key || Object.keys(D.KEYS).some(function (key) { return D.KEYS[key] === event.key; })) {
        refreshData();
        renderAll();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) updateClock();
    });
  }

  function renderAll() {
    renderSummary();
    renderOrderFilters();
    renderOrders();
    renderProducts();
    updateClock();
  }

  function updateClock() {
    const status = D.getStoreStatus();
    if (els.adminStoreStatus) els.adminStoreStatus.classList.toggle('is-closed', !status.open);
    if (els.adminStoreStatusLabel) {
      els.adminStoreStatusLabel.textContent = (status.open ? 'Buka' : 'Tutup') + ' · ' + status.clock;
    }
    if (els.adminToday) {
      let dateText = '';
      try {
        dateText = new Intl.DateTimeFormat('id-ID', {
          timeZone: D.STORE.timezone,
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }).format(new Date());
      } catch (error) {
        dateText = new Date().toLocaleDateString('id-ID');
      }
      els.adminToday.textContent = dateText + ' · ' + status.clock;
    }
  }

  function renderSummary() {
    const orders = state.orders;
    const total = orders.length;
    const pending = orders.filter(function (order) { return order.status === 'pending'; }).length;
    const completed = orders.filter(function (order) { return order.status === 'received'; }).length;
    const revenue = orders.filter(function (order) { return order.status !== 'cancelled'; }).reduce(function (sum, order) {
      return sum + (Number(order.total) || 0);
    }, 0);

    if (els.statTotalOrders) els.statTotalOrders.textContent = String(total);
    if (els.statPending) els.statPending.textContent = String(pending);
    if (els.statCompleted) els.statCompleted.textContent = String(completed);
    if (els.statRevenue) els.statRevenue.textContent = D.formatRupiah(revenue);
  }

  function switchTab(tab) {
    state.tab = tab === 'products' ? 'products' : 'orders';
    const ordersActive = state.tab === 'orders';

    if (els.tabOrders) {
      els.tabOrders.classList.toggle('is-active', ordersActive);
      els.tabOrders.setAttribute('aria-selected', ordersActive ? 'true' : 'false');
    }
    if (els.tabProducts) {
      els.tabProducts.classList.toggle('is-active', !ordersActive);
      els.tabProducts.setAttribute('aria-selected', !ordersActive ? 'true' : 'false');
    }
    if (els.ordersPanel) els.ordersPanel.classList.toggle('hidden', !ordersActive);
    if (els.productsPanel) els.productsPanel.classList.toggle('hidden', ordersActive);
  }

  function renderOrderFilters() {
    if (!els.orderFilterTabs) return;
    const filters = [{ id: 'all', label: 'Semua' }].concat(D.STATUS_ORDER.map(function (status) {
      return { id: status, label: D.getStatusMeta(status).label };
    }));

    els.orderFilterTabs.innerHTML = filters.map(function (filter) {
      const count = filter.id === 'all'
        ? state.orders.length
        : state.orders.filter(function (order) { return order.status === filter.id; }).length;
      const active = state.orderFilter === filter.id;
      return '<button type="button" class="filter-tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-filter="' + D.escapeHtml(filter.id) + '">' + D.escapeHtml(filter.label) + ' · ' + count + '</button>';
    }).join('');
  }

  function getSortedOrders() {
    return state.orders.slice().sort(function (a, b) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  function renderOrders() {
    if (!els.ordersList) return;
    const allSorted = getSortedOrders();
    const orders = state.orderFilter === 'all'
      ? allSorted
      : allSorted.filter(function (order) { return order.status === state.orderFilter; });

    if (!orders.length) {
      els.ordersList.innerHTML = '';
      if (els.ordersEmpty) {
        els.ordersEmpty.classList.remove('hidden');
        const title = els.ordersEmpty.querySelector('h3');
        const text = els.ordersEmpty.querySelector('p');
        const link = els.ordersEmpty.querySelector('a');
        if (allSorted.length === 0) {
          if (title) title.textContent = 'Belum ada pesanan';
          if (text) text.textContent = 'Pesanan dari halaman pelanggan akan muncul di sini secara otomatis.';
          if (link) link.classList.remove('hidden');
        } else {
          if (title) title.textContent = 'Tidak ada pesanan di filter ini';
          if (text) text.textContent = 'Coba pilih filter status lain untuk melihat pesanan lainnya.';
          if (link) link.classList.add('hidden');
        }
      }
      return;
    }

    if (els.ordersEmpty) els.ordersEmpty.classList.add('hidden');

    els.ordersList.innerHTML = orders.map(function (order) {
      const meta = D.getStatusMeta(order.status);
      const customer = order.customer || {};
      const isDelivery = customer.method === 'delivery';
      const methodLabel = isDelivery ? 'Antar / Kirim' : 'Ambil di Toko';
      const items = Array.isArray(order.items) ? order.items : [];
      const itemRows = items.map(function (item) {
        return '<div class="order-item-row"><span>' + D.escapeHtml(item.name) + ' × ' + item.qty + '</span><span>' + D.formatRupiah(item.subtotal) + '</span></div>';
      }).join('');

      let nextLabel = '';
      if (meta.next) {
        if (order.status === 'pending') nextLabel = 'Konfirmasi Pesanan';
        else if (order.status === 'processing') nextLabel = isDelivery ? 'Kirim Pesanan' : 'Siap Diambil';
        else if (order.status === 'shipped') nextLabel = 'Tandai Diterima';
        else nextLabel = meta.nextLabel;
      }

      const actionButtons = [];
      if (meta.next) {
        actionButtons.push(
          '<button type="button" class="btn btn-primary" data-action="advance" data-id="' + D.escapeHtml(order.id) + '">' +
            '<svg width="16" height="16" aria-hidden="true"><use href="#i-check"></use></svg>' +
            D.escapeHtml(nextLabel) +
          '</button>'
        );
      }
      if (order.status !== 'received' && order.status !== 'cancelled') {
        actionButtons.push('<button type="button" class="btn btn-danger-soft" data-action="cancel" data-id="' + D.escapeHtml(order.id) + '">Batalkan</button>');
      }
      actionButtons.push(
        '<button type="button" class="btn btn-secondary icon-only" data-action="wa" data-id="' + D.escapeHtml(order.id) + '" aria-label="Chat pelanggan ' + D.escapeHtml(customer.name || order.id) + ' via WhatsApp" title="Chat pelanggan via WhatsApp">' +
          '<svg width="18" height="18" aria-hidden="true"><use href="#i-wa"></use></svg>' +
        '</button>'
      );

      return (
        '<article class="order-card">' +
          '<div class="order-head">' +
            '<div class="min-w-0">' +
              '<p class="order-id">' + D.escapeHtml(order.id) + '</p>' +
              '<p class="order-date">' + D.escapeHtml(D.formatDateTime(order.createdAt)) + '</p>' +
            '</div>' +
            '<span class="badge ' + meta.badge + '">' + D.escapeHtml(meta.label) + '</span>' +
          '</div>' +
          '<div class="order-customer">' +
            '<strong>' + D.escapeHtml(customer.name || 'Tanpa nama') + '</strong>' +
            (customer.whatsapp ? '<span class="tabular">' + D.escapeHtml(customer.whatsapp) + '</span>' : '') +
            '<span class="order-chip">' +
              '<svg width="13" height="13" aria-hidden="true"><use href="' + (isDelivery ? '#i-truck' : '#i-store') + '"></use></svg>' +
              methodLabel +
            '</span>' +
            (order.status === 'cancelled' && order.stockRestored ? '<span class="order-chip">Stok dikembalikan</span>' : '') +
          '</div>' +
          '<div class="order-items">' + itemRows + '</div>' +
          (isDelivery && customer.address ? '<p class="order-address"><strong>Alamat:</strong> ' + D.escapeHtml(customer.address) + '</p>' : '') +
          (customer.note ? '<p class="order-note"><strong>Catatan:</strong> ' + D.escapeHtml(customer.note) + '</p>' : '') +
          '<div class="order-total-row"><span>Total ' + (order.itemCount || 0) + ' item</span><strong>' + D.formatRupiah(order.total) + '</strong></div>' +
          '<div class="order-actions">' + actionButtons.join('') + '</div>' +
        '</article>'
      );
    }).join('');
  }

  function advanceOrder(orderId) {
    const orders = D.getOrders();
    const order = orders.find(function (item) { return item.id === orderId; });
    if (!order) {
      refreshData();
      renderAll();
      toast('Pesanan tidak ditemukan.', 'error');
      return;
    }
    const meta = D.getStatusMeta(order.status);
    if (!meta.next) return;

    const oldStatus = order.status;
    order.status = meta.next;
    order.updatedAt = new Date().toISOString();

    if (!D.saveOrders(orders)) {
      refreshData();
      renderAll();
      toast('Gagal menyimpan perubahan status.', 'error');
      return;
    }

    refreshData();
    renderAll();
    toast(orderId + ' → ' + D.getStatusMeta(meta.next).label, 'success', 2200);
  }

  function openCancelConfirm(orderId) {
    const order = state.orders.find(function (item) { return item.id === orderId; });
    if (!order) return;
    if (order.status === 'cancelled') {
      toast('Pesanan ini sudah dibatalkan.', 'error');
      return;
    }
    if (order.status === 'received') {
      toast('Pesanan yang sudah diterima tidak bisa dibatalkan.', 'error');
      return;
    }
    state.confirmAction = { type: 'cancel', orderId: orderId };
    if (els.confirmTitle) els.confirmTitle.textContent = 'Batalkan pesanan?';
    if (els.confirmMessage) {
      els.confirmMessage.textContent = 'Pesanan ' + orderId + ' akan dibatalkan dan stok produk dikembalikan otomatis ke toko. Tindakan ini tidak bisa diurungkan.';
    }
    openModal('confirm');
  }

  function cancelOrder(orderId) {
    const oldOrders = D.getOrders();
    const oldProducts = D.getProducts();
    const order = oldOrders.find(function (item) { return item.id === orderId; });

    if (!order) {
      refreshData();
      renderAll();
      toast('Pesanan tidak ditemukan.', 'error');
      return;
    }
    if (order.status === 'cancelled' || order.stockRestored) {
      refreshData();
      renderAll();
      toast('Pesanan ini sudah dibatalkan sebelumnya.', 'error');
      return;
    }
    if (order.status === 'received') {
      toast('Pesanan yang sudah diterima tidak bisa dibatalkan.', 'error');
      return;
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const newProducts = oldProducts.map(function (product) {
      const restoreQty = items.reduce(function (sum, item) {
        return item.productId === product.id ? sum + (Number(item.qty) || 0) : sum;
      }, 0);
      if (!restoreQty) return Object.assign({}, product);
      return Object.assign({}, product, { stock: (Number(product.stock) || 0) + restoreQty });
    });

    const now = new Date().toISOString();
    const newOrders = oldOrders.map(function (item) {
      if (item.id !== orderId) return item;
      return Object.assign({}, item, {
        status: 'cancelled',
        stockRestored: true,
        cancelledAt: now,
        updatedAt: now
      });
    });

    const productsSaved = D.saveProducts(newProducts);
    const ordersSaved = D.saveOrders(newOrders);
    if (!productsSaved || !ordersSaved) {
      D.saveProducts(oldProducts);
      D.saveOrders(oldOrders);
      toast('Gagal membatalkan pesanan. Data tidak diubah.', 'error');
      return;
    }

    refreshData();
    renderAll();
    toast('Pesanan ' + orderId + ' dibatalkan. Stok dikembalikan.', 'success', 2600);
  }

  function contactCustomer(orderId) {
    const order = state.orders.find(function (item) { return item.id === orderId; });
    if (!order) return;
    const customer = order.customer || {};
    const phone = D.normalizeWhatsApp(customer.whatsapp);
    if (!D.isValidWhatsApp(phone)) {
      toast('Nomor WhatsApp pelanggan tidak valid.', 'error');
      return;
    }
    const meta = D.getStatusMeta(order.status);
    const message = 'Halo ' + (customer.name || 'Kak') + ', ini admin ' + D.STORE.name +
      '. Pesanan ' + order.id + ' dengan status "' + meta.label + '" total ' + D.formatRupiah(order.total) +
      '. Mohon konfirmasi agar segera kami proses. Terima kasih!';
    window.open(D.buildWhatsAppUrl(phone, message), '_blank');
  }

  function getStockInfo(stock) {
    const value = Math.max(0, Number(stock) || 0);
    if (value <= 0) return { label: 'Habis', className: 'is-out' };
    if (value <= 5) return { label: 'Stok Terbatas', className: 'is-low' };
    return { label: 'Tersedia', className: '' };
  }

  function productImageFallback() {
    return "this.onerror=null;this.src='" + D.IMAGES.fallback + "'";
  }

  function renderProducts() {
    if (!els.productsList) return;
    if (els.productAdminSummary) els.productAdminSummary.textContent = state.products.length + ' produk';

    els.productsList.innerHTML = state.products.map(function (product) {
      const stock = Math.max(0, Number(product.stock) || 0);
      const stockInfo = getStockInfo(stock);
      const name = D.escapeHtml(product.name);
      const id = D.escapeHtml(product.id);
      const image = D.escapeHtml(product.image || D.IMAGES.fallback);
      const category = D.escapeHtml(getCategoryLabel(product.category));
      const unit = D.escapeHtml(product.unit || 'pcs');

      return (
        '<article class="product-admin-row">' +
          '<img class="product-admin-img" src="' + image + '" alt="' + name + '" width="62" height="62" loading="lazy" onerror="' + productImageFallback() + '">' +
          '<div class="product-admin-info">' +
            '<p class="product-admin-name">' + name + '</p>' +
            '<p class="product-admin-meta">' + category + ' · ' + D.formatRupiah(product.price) + ' / ' + unit + '</p>' +
            '<div class="mt-1"><span class="stock-badge ' + stockInfo.className + '">' + stockInfo.label + '</span></div>' +
          '</div>' +
          '<div class="product-admin-actions">' +
            '<div class="stock-control" aria-label="Stok ' + name + '">' +
              '<button type="button" class="qty-btn" data-action="stock-dec" data-id="' + id + '" aria-label="Kurangi stok ' + name + '"' + (stock <= 0 ? ' disabled' : '') + '>' +
                '<svg width="16" height="16" aria-hidden="true"><use href="#i-minus"></use></svg>' +
              '</button>' +
              '<span class="stock-control-value" aria-live="polite">' + stock + '</span>' +
              '<button type="button" class="qty-btn" data-action="stock-inc" data-id="' + id + '" aria-label="Tambah stok ' + name + '">' +
                '<svg width="16" height="16" aria-hidden="true"><use href="#i-plus"></use></svg>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-product" data-id="' + id + '">' +
              '<svg width="15" height="15" aria-hidden="true"><use href="#i-edit"></use></svg>' +
              'Edit' +
            '</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function getCategoryLabel(categoryId) {
    const category = D.CATEGORIES.find(function (item) { return item.id === categoryId; });
    return category && category.id !== 'semua' ? category.label : 'Lainnya';
  }

  function adjustStock(productId, delta) {
    const products = D.getProducts();
    const product = products.find(function (item) { return item.id === productId; });
    if (!product) return;
    const current = Math.max(0, Number(product.stock) || 0);
    const next = current + delta;
    if (next < 0) {
      toast('Stok tidak bisa kurang dari 0.', 'error');
      return;
    }
    product.stock = next;
    if (!D.saveProducts(products)) {
      refreshData();
      renderProducts();
      toast('Gagal menyimpan stok.', 'error');
      return;
    }
    state.products = products;
    renderProducts();
  }

  function populateCategoryOptions() {
    if (!els.productCategory) return;
    els.productCategory.innerHTML = D.CATEGORIES.filter(function (category) {
      return category.id !== 'semua';
    }).map(function (category) {
      return '<option value="' + D.escapeHtml(category.id) + '">' + D.escapeHtml(category.label) + '</option>';
    }).join('');
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'produk';
  }

  function makeProductId(name, products) {
    const base = slugify(name);
    let candidate = base;
    let counter = 2;
    const used = new Set(products.map(function (product) { return product.id; }));
    while (used.has(candidate)) {
      candidate = base + '-' + counter;
      counter += 1;
    }
    return candidate;
  }

  function setProductError(message, focusEl) {
    if (!els.productFormError) return;
    els.productFormError.textContent = message;
    els.productFormError.classList.remove('hidden');
    if (focusEl) focusEl.focus({ preventScroll: false });
  }

  function hideProductError() {
    if (!els.productFormError) return;
    els.productFormError.textContent = '';
    els.productFormError.classList.add('hidden');
  }

  function updateProductImagePreview() {
    if (!els.productImagePreview) return;
    const path = (els.productImage && els.productImage.value.trim()) || D.IMAGES.fallback;
    els.productImagePreview.onerror = function () {
      this.onerror = null;
      this.src = D.IMAGES.fallback;
    };
    if (els.productImagePreview.getAttribute('src') !== path) {
      els.productImagePreview.src = path;
    }
  }

  function openProductModal(productId) {
    const product = productId ? state.products.find(function (item) { return item.id === productId; }) : null;
    if (productId && !product) {
      toast('Produk tidak ditemukan.', 'error');
      return;
    }

    state.editingProductId = product ? product.id : null;
    hideProductError();
    if (els.productForm) els.productForm.reset();
    populateCategoryOptions();

    if (els.productModalTitle) els.productModalTitle.textContent = product ? 'Edit Produk' : 'Tambah Produk';
    if (els.productSaveBtn) els.productSaveBtn.textContent = product ? 'Simpan Perubahan' : 'Simpan Produk';

    if (els.productId) els.productId.value = product ? product.id : '';
    if (els.productName) els.productName.value = product ? product.name : '';
    if (els.productCategory) els.productCategory.value = product && product.category ? product.category : 'undangan';
    if (els.productUnit) els.productUnit.value = product ? (product.unit || 'pcs') : 'pcs';
    if (els.productPrice) els.productPrice.value = product ? String(Number(product.price) || 0) : '';
    if (els.productStock) els.productStock.value = product ? String(Math.max(0, Number(product.stock) || 0)) : '';
    if (els.productDescription) els.productDescription.value = product ? (product.description || '') : '';
    if (els.productImage) els.productImage.value = product ? (product.image || '') : '';
    updateProductImagePreview();

    openModal('product');
    window.setTimeout(function () {
      if (els.productName) els.productName.focus({ preventScroll: true });
    }, 120);
  }

  function handleProductSubmit(event) {
    event.preventDefault();
    if (state.isSavingProduct) return;

    const name = els.productName ? els.productName.value.trim() : '';
    const category = els.productCategory ? els.productCategory.value : '';
    const unit = (els.productUnit ? els.productUnit.value.trim() : '') || 'pcs';
    const priceRaw = els.productPrice ? els.productPrice.value.trim() : '';
    const stockRaw = els.productStock ? els.productStock.value.trim() : '';
    const description = els.productDescription ? els.productDescription.value.trim() : '';
    const imageRaw = els.productImage ? els.productImage.value.trim() : '';

    if (name.length < 2) {
      setProductError('Nama produk minimal 2 karakter.', els.productName);
      return;
    }
    if (!D.CATEGORIES.some(function (item) { return item.id === category && item.id !== 'semua'; })) {
      setProductError('Kategori tidak valid.', els.productCategory);
      return;
    }
    if (priceRaw === '' || !Number.isFinite(Number(priceRaw)) || !Number.isInteger(Number(priceRaw)) || Number(priceRaw) < 0) {
      setProductError('Harga harus berupa angka bulat 0 atau lebih.', els.productPrice);
      return;
    }
    if (stockRaw === '' || !Number.isFinite(Number(stockRaw)) || !Number.isInteger(Number(stockRaw)) || Number(stockRaw) < 0) {
      setProductError('Stok harus berupa angka bulat 0 atau lebih.', els.productStock);
      return;
    }

    const price = Number(priceRaw);
    const stock = Number(stockRaw);
    const image = imageRaw || D.IMAGES.fallback;

    state.isSavingProduct = true;
    if (els.productSaveBtn) els.productSaveBtn.disabled = true;
    hideProductError();

    try {
      const products = D.getProducts();
      const now = new Date().toISOString();

      if (state.editingProductId) {
        const index = products.findIndex(function (item) { return item.id === state.editingProductId; });
        if (index === -1) {
          setProductError('Produk tidak ditemukan. Muat ulang data lalu coba lagi.');
          refreshData();
          renderAll();
          return;
        }
        products[index] = Object.assign({}, products[index], {
          name: name,
          category: category,
          unit: unit,
          price: price,
          stock: stock,
          description: description,
          image: image,
          updatedAt: now
        });
      } else {
        products.push({
          id: makeProductId(name, products),
          name: name,
          category: category,
          unit: unit,
          price: price,
          stock: stock,
          description: description,
          image: image,
          createdAt: now,
          updatedAt: now
        });
      }

      if (!D.saveProducts(products)) {
        setProductError('Gagal menyimpan produk ke penyimpanan lokal. Coba lagi.');
        return;
      }

      const wasEditing = !!state.editingProductId;
      state.products = products;
      state.editingProductId = null;
      closeModal('product');
      refreshData();
      renderAll();
      toast(wasEditing ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.', 'success');
    } catch (error) {
      console.error('Simpan produk error:', error);
      setProductError('Terjadi kesalahan saat menyimpan produk. Coba lagi.');
    } finally {
      state.isSavingProduct = false;
      if (els.productSaveBtn) els.productSaveBtn.disabled = false;
    }
  }

  function openModal(name) {
    const modal = name === 'product' ? els.productModal : els.confirmModal;
    if (!modal) return;
    state.lastFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    state.activeModal = name;
    syncBodyLock();
  }

  function closeModal(name) {
    const modal = name === 'product' ? els.productModal : els.confirmModal;
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (state.activeModal === name) state.activeModal = null;
    syncBodyLock();
    if (state.lastFocus && typeof state.lastFocus.focus === 'function' && document.contains(state.lastFocus)) {
      try {
        state.lastFocus.focus({ preventScroll: true });
      } catch (error) {
        // Abaikan jika elemen tidak bisa difokuskan.
      }
    }
    state.lastFocus = null;
  }

  function closeAllModals() {
    if (els.productModal) {
      els.productModal.classList.remove('open');
      els.productModal.setAttribute('aria-hidden', 'true');
    }
    if (els.confirmModal) {
      els.confirmModal.classList.remove('open');
      els.confirmModal.setAttribute('aria-hidden', 'true');
    }
    state.activeModal = null;
    state.confirmAction = null;
    syncBodyLock();
  }

  function syncBodyLock() {
    const anyOpen = [els.productModal, els.confirmModal].some(function (modal) {
      return !!modal && modal.classList.contains('open');
    });
    document.body.classList.toggle('no-scroll', anyOpen);
  }

  function toast(message, type, duration) {
    if (!els.toastStack) return;
    while (els.toastStack.children.length >= 3) {
      els.toastStack.removeChild(els.toastStack.firstElementChild);
    }
    const node = document.createElement('div');
    node.className = 'toast' + (type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : '');
    node.setAttribute('role', type === 'error' ? 'alert' : 'status');
    node.textContent = message;
    els.toastStack.appendChild(node);

    const timeout = typeof duration === 'number' ? duration : 2600;
    window.setTimeout(function () {
      node.classList.add('is-leaving');
      window.setTimeout(function () {
        if (node.parentNode === els.toastStack) els.toastStack.removeChild(node);
      }, 260);
    }, timeout);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
