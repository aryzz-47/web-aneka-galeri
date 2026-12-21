(function () {
  'use strict';

  const D = window.AGData;
  if (!D) {
    console.error('AGData tidak ditemukan. Pastikan js/data.js dimuat sebelum js/app.js.');
    return;
  }

  const state = {
    products: [],
    cart: [],
    orders: [],
    category: 'semua',
    checkoutMode: false,
    isSubmitting: false,
    activeSheet: null,
    lastFocus: null
  };

  const els = {};
  let checkoutBtnDefaultHtml = '';
  let clockTimer = null;
  let islandNoticeTimer = null;
  const mobileMedia = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 767px)') : null;

  function $(id) {
    return document.getElementById(id);
  }

  function isMobileViewport() {
    return mobileMedia ? mobileMedia.matches : window.innerWidth <= 767;
  }

  function cacheEls() {
    [
      'dynamicIsland', 'islandExpand', 'historyBtn', 'cartBtn', 'navCartBadge', 'navCartCount',
      'islandStoreStatus', 'islandStoreStatusLabel', 'islandNotice',
      'bottomNav', 'bottomNavHome', 'bottomNavCatalog', 'bottomNavCart', 'bottomNavHistory', 'bottomNavCartBadge',
      'navCartTotal', 'navCheckoutBtn', 'storeStatusPill', 'storeStatusLabel', 'storeStatusNote',
      'wibClock', 'heroWaBtn', 'heroImg', 'categoryTabs', 'productGrid', 'productCount',
      'reviewGrid', 'reviewsMapsBtn', 'mapFrame', 'storeAddress', 'footerStatus', 'mapsLinkBtn',
      'locationWaBtn', 'footerMapsLink', 'year', 'cartSheet', 'cartBackBtn', 'cartCloseBtn',
      'cartEyebrow', 'cartTitle', 'cartView', 'selectAllItems', 'cartItemSummary', 'cartItems',
      'cartEmpty', 'cartEmptyBrowseBtn', 'checkoutView', 'checkoutSummary', 'checkoutName',
      'checkoutPhone', 'checkoutAddress', 'checkoutNote', 'checkoutError', 'checkoutSubmit',
      'cartFooter', 'cartTotal', 'goCheckoutBtn', 'addressField', 'historySheet',
      'historyCloseBtn', 'historyList', 'historyEmpty', 'historyEmptyBrowseBtn', 'successModal',
      'successOrderId', 'successWaLink', 'successHistoryBtn', 'successCloseBtn', 'toastStack'
    ].forEach(function (id) {
      els[id] = $(id);
    });

    checkoutBtnDefaultHtml = els.checkoutSubmit ? els.checkoutSubmit.innerHTML : '';
  }

  function init() {
    cacheEls();
    bindStaticEvents();
    refreshFromStorage();
    reconcileCart(false);
    renderStaticContent();
    renderReviews();
    renderAll();
    updateClock();

    if (clockTimer) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(updateClock, 30000);

    if (mobileMedia) {
      const handleViewportChange = function () { updateNav(); };
      if (typeof mobileMedia.addEventListener === 'function') mobileMedia.addEventListener('change', handleViewportChange);
      else if (typeof mobileMedia.addListener === 'function') mobileMedia.addListener(handleViewportChange);
    }

    if (!D.storageAvailable) {
      toast('Penyimpanan lokal browser tidak aktif. Data hanya tersimpan sementara di halaman ini.', 'error', 5200);
    }
  }

  function refreshFromStorage() {
    state.products = D.getProducts();
    state.cart = D.getCart();
    state.orders = D.getOrders();
  }

  function renderStaticContent() {
    const store = D.STORE;
    const images = D.IMAGES;

    if (els.heroImg) {
      els.heroImg.onerror = function () {
        this.onerror = null;
        this.src = images.fallback;
      };
      els.heroImg.src = images.hero;
    }
    if (els.storeAddress) els.storeAddress.textContent = store.address;
    if (els.year) els.year.textContent = String(new Date().getFullYear());

    const heroMessage = 'Halo ' + store.name + ', saya ingin bertanya tentang layanan cetak/fotocopy.';
    if (els.heroWaBtn) els.heroWaBtn.href = D.buildWhatsAppUrl(store.whatsapp, heroMessage);
    if (els.locationWaBtn) els.locationWaBtn.href = D.buildWhatsAppUrl(store.whatsapp, 'Halo ' + store.name + ', saya ingin menghubungi admin.');

    if (els.mapsLinkBtn) els.mapsLinkBtn.href = store.mapsUrl;
    if (els.footerMapsLink) els.footerMapsLink.href = store.mapsUrl;
    if (els.reviewsMapsBtn) els.reviewsMapsBtn.href = store.mapsUrl;
    if (els.mapFrame) els.mapFrame.src = store.mapsEmbed;

    document.querySelectorAll('a[href="https://wa.me/6285293250165"]').forEach(function (link) {
      link.href = D.buildWhatsAppUrl(store.whatsapp, 'Halo ' + store.name + ', saya ingin bertanya.');
    });
  }

  function bindStaticEvents() {
    if (els.cartBtn) els.cartBtn.addEventListener('click', function () { openCart(false); });
    if (els.historyBtn) els.historyBtn.addEventListener('click', openHistory);
    if (els.bottomNavHome) els.bottomNavHome.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    if (els.bottomNavCart) els.bottomNavCart.addEventListener('click', function () { openCart(false); });
    if (els.bottomNavHistory) els.bottomNavHistory.addEventListener('click', openHistory);
    if (els.navCheckoutBtn) els.navCheckoutBtn.addEventListener('click', function () { openCart(true); });
    if (els.cartCloseBtn) els.cartCloseBtn.addEventListener('click', function () { closeSheet('cart'); });
    if (els.historyCloseBtn) els.historyCloseBtn.addEventListener('click', function () { closeSheet('history'); });
    if (els.cartBackBtn) els.cartBackBtn.addEventListener('click', backToCart);
    if (els.cartEmptyBrowseBtn) els.cartEmptyBrowseBtn.addEventListener('click', function () { closeSheet('cart'); scrollToMenu(); });
    if (els.historyEmptyBrowseBtn) els.historyEmptyBrowseBtn.addEventListener('click', function () { closeSheet('history'); scrollToMenu(); });
    if (els.goCheckoutBtn) els.goCheckoutBtn.addEventListener('click', enterCheckout);
    if (els.selectAllItems) els.selectAllItems.addEventListener('change', function (event) { toggleAll(event.target.checked); });
    if (els.successCloseBtn) els.successCloseBtn.addEventListener('click', function () { closeSuccess(); });
    if (els.successHistoryBtn) els.successHistoryBtn.addEventListener('click', function () {
      closeSuccess();
      openHistory();
    });

    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        const target = el.getAttribute('data-close');
        if (target === 'cart') closeSheet('cart');
        if (target === 'history') closeSheet('history');
        if (target === 'success') closeSuccess();
      });
    });

    if (els.categoryTabs) {
      els.categoryTabs.addEventListener('click', function (event) {
        const button = event.target.closest('[data-category]');
        if (!button) return;
        state.category = button.getAttribute('data-category') || 'semua';
        renderCategoryTabs();
        renderProducts();
      });
    }

    if (els.productGrid) {
      els.productGrid.addEventListener('click', function (event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const id = button.getAttribute('data-id');
        const action = button.getAttribute('data-action');
        if (action === 'add' || action === 'inc') addToCart(id);
        if (action === 'dec') changeQty(id, -1);
      });
    }

    if (els.cartItems) {
      els.cartItems.addEventListener('click', function (event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const id = button.getAttribute('data-id');
        const action = button.getAttribute('data-action');
        if (action === 'inc') changeQty(id, 1);
        if (action === 'dec') changeQty(id, -1);
        if (action === 'remove') removeCartItem(id);
      });

      els.cartItems.addEventListener('change', function (event) {
        const checkbox = event.target.closest('.cart-check');
        if (!checkbox) return;
        toggleItem(checkbox.getAttribute('data-id'), checkbox.checked);
      });
    }

    if (els.checkoutView) {
      els.checkoutView.addEventListener('submit', handleCheckoutSubmit);
      els.checkoutView.addEventListener('change', function (event) {
        if (event.target && event.target.name === 'fulfillment') updateAddressVisibility();
      });
      els.checkoutView.addEventListener('input', function () {
        if (els.checkoutError && !els.checkoutError.classList.contains('hidden')) hideCheckoutError();
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (els.successModal && els.successModal.classList.contains('open')) {
        closeSuccess();
        return;
      }
      if (state.activeSheet) closeSheet(state.activeSheet);
    });

    window.addEventListener('storage', function (event) {
      if (!event || !event.key || Object.keys(D.KEYS).some(function (key) { return D.KEYS[key] === event.key; })) {
        refreshFromStorage();
        reconcileCart(true);
        renderAll();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) updateClock();
    });
  }

  function renderAll() {
    renderCategoryTabs();
    renderProducts();
    renderCart();
    renderHistory();
    updateNav();
    updateClock();
  }

  function updateClock() {
    const status = D.getStoreStatus();
    if (els.storeStatusPill) els.storeStatusPill.classList.toggle('is-closed', !status.open);
    if (els.storeStatusLabel) els.storeStatusLabel.textContent = status.label;
    if (els.islandStoreStatus) els.islandStoreStatus.classList.toggle('is-closed', !status.open);
    if (els.islandStoreStatusLabel) els.islandStoreStatusLabel.textContent = status.label;
    if (els.storeStatusNote) els.storeStatusNote.textContent = status.note;
    if (els.wibClock) els.wibClock.textContent = 'Sekarang ' + status.clock;
    if (els.footerStatus) {
      els.footerStatus.textContent = status.open ? 'Buka sekarang · ' + status.clock : 'Sedang tutup · ' + status.clock;
      els.footerStatus.style.color = status.open ? 'var(--green-dark)' : 'var(--red-dark)';
    }
  }

  function renderCategoryTabs() {
    if (!els.categoryTabs) return;
    els.categoryTabs.innerHTML = D.CATEGORIES.map(function (category) {
      const active = category.id === state.category;
      return '<button type="button" class="pill-tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-category="' + D.escapeHtml(category.id) + '">' + D.escapeHtml(category.label) + '</button>';
    }).join('');
  }

  function getProductById(id) {
    return state.products.find(function (product) { return product.id === id; }) || null;
  }

  function getCartItem(productId) {
    return state.cart.find(function (item) { return item.productId === productId; }) || null;
  }

  function getCartQty(productId) {
    const item = getCartItem(productId);
    return item ? item.qty : 0;
  }

  function getCategoryLabel(categoryId) {
    const category = D.CATEGORIES.find(function (item) { return item.id === categoryId; });
    return category ? category.label : 'Lainnya';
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
    if (!els.productGrid) return;

    const products = state.products.filter(function (product) {
      return state.category === 'semua' || product.category === state.category;
    });

    if (els.productCount) els.productCount.textContent = products.length + ' layanan';

    if (!products.length) {
      els.productGrid.innerHTML = '<div class="empty-state col-span-full"><span class="empty-icon" aria-hidden="true"><svg width="28" height="28"><use href="#i-package"></use></svg></span><h3>Belum ada layanan di kategori ini</h3><p>Coba pilih kategori lain atau lihat semua layanan.</p></div>';
      return;
    }

    els.productGrid.innerHTML = products.map(function (product) {
      const stock = Math.max(0, Number(product.stock) || 0);
      const stockInfo = getStockInfo(stock);
      const qty = getCartQty(product.id);
      const out = stock <= 0;
      const name = D.escapeHtml(product.name);
      const image = D.escapeHtml(product.image || D.IMAGES.fallback);
      const unit = D.escapeHtml(product.unit || 'pcs');
      const desc = D.escapeHtml(product.description || '');
      const categoryLabel = D.escapeHtml(getCategoryLabel(product.category));

      let actionHtml = '';
      if (out) {
        actionHtml = '<button type="button" class="add-btn" disabled>Stok Habis</button>';
      } else if (qty > 0) {
        actionHtml =
          '<div class="qty-stepper" aria-label="Jumlah ' + name + ' di keranjang">' +
            '<button type="button" class="qty-btn" data-action="dec" data-id="' + D.escapeHtml(product.id) + '" aria-label="Kurangi ' + name + '"' + (qty <= 1 ? ' disabled' : '') + '>' +
              '<svg width="18" height="18" aria-hidden="true"><use href="#i-minus"></use></svg>' +
            '</button>' +
            '<span class="qty-value">' + qty + '</span>' +
            '<button type="button" class="qty-btn" data-action="inc" data-id="' + D.escapeHtml(product.id) + '" aria-label="Tambah ' + name + '"' + (qty >= stock ? ' disabled' : '') + '>' +
              '<svg width="18" height="18" aria-hidden="true"><use href="#i-plus"></use></svg>' +
            '</button>' +
          '</div>';
      } else {
        actionHtml = '<button type="button" class="add-btn" data-action="add" data-id="' + D.escapeHtml(product.id) + '">' +
          '<svg width="16" height="16" aria-hidden="true"><use href="#i-plus"></use></svg> Tambah</button>';
      }

      return (
        '<article class="product-card">' +
          '<div class="product-media">' +
            '<img src="' + image + '" alt="' + name + '" width="600" height="600" loading="lazy" decoding="async" onerror="' + productImageFallback() + '">' +
          '</div>' +
          '<div class="product-body">' +
            '<span class="product-cat">' + categoryLabel + '</span>' +
            '<h3 class="product-name line-clamp-2">' + name + '</h3>' +
            '<p class="product-desc line-clamp-2">' + desc + '</p>' +
            '<div class="product-foot">' +
              '<div class="product-badges"><span class="stock-badge ' + stockInfo.className + '">' + stockInfo.label + '</span></div>' +
              '<div class="product-price-row">' +
                '<span class="product-price">' + D.formatRupiah(product.price) + '</span>' +
                '<span class="product-unit">/ ' + unit + '</span>' +
              '</div>' +
              '<div class="product-action">' + actionHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderReviews() {
    if (!els.reviewGrid) return;
    els.reviewGrid.innerHTML = D.REVIEWS.map(function (review) {
      const rating = Math.max(1, Math.min(5, Number(review.rating) || 5));
      const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
      const avatar = D.escapeHtml(review.avatar || D.IMAGES.fallback);
      return (
        '<article class="review-card">' +
          '<div class="review-top">' +
            '<img class="review-avatar" src="' + avatar + '" alt="Avatar ' + D.escapeHtml(review.name) + '" width="44" height="44" loading="lazy" onerror="' + productImageFallback() + '">' +
            '<div class="min-w-0"><span class="review-name">' + D.escapeHtml(review.name) + '</span><span class="review-time">' + D.escapeHtml(review.time) + '</span></div>' +
            '<span class="review-stars" aria-label="' + rating + ' dari 5 bintang">' + stars + '</span>' +
          '</div>' +
          '<p class="review-text">“' + D.escapeHtml(review.text) + '”</p>' +
          '<span class="review-google"><svg width="12" height="12" aria-hidden="true"><use href="#i-star"></use></svg> Google Reviews</span>' +
        '</article>'
      );
    }).join('');
  }

  function reconcileCart(notify) {
    const productsById = new Map();
    state.products.forEach(function (product) { productsById.set(product.id, product); });

    let changed = false;
    let removed = 0;
    let adjusted = 0;
    const next = [];

    state.cart.forEach(function (item) {
      const product = productsById.get(item.productId);
      if (!product) {
        changed = true;
        removed += 1;
        return;
      }

      const stock = Math.max(0, Number(product.stock) || 0);
      let qty = Math.max(1, parseInt(item.qty, 10) || 1);
      let selected = item.selected !== false;

      if (stock > 0 && qty > stock) {
        qty = stock;
        adjusted += 1;
        changed = true;
      }
      if (stock <= 0) {
        selected = false;
        if (item.selected !== false) changed = true;
      }
      if (qty !== item.qty || selected !== item.selected) changed = true;

      next.push({ productId: item.productId, qty: qty, selected: selected });
    });

    if (changed) {
      state.cart = next;
      D.saveCart(state.cart);
      if (notify) {
        if (removed > 0) toast('Beberapa item di keranjang sudah tidak tersedia.', 'error');
        else if (adjusted > 0) toast('Jumlah item disesuaikan dengan stok terbaru.', 'error');
      }
    }
  }

  function getDetailedCart() {
    return state.cart.map(function (item) {
      return { productId: item.productId, qty: item.qty, selected: item.selected, product: getProductById(item.productId) };
    }).filter(function (item) { return !!item.product; });
  }

  function getSelectedCartItems() {
    return getDetailedCart().filter(function (item) {
      const stock = Math.max(0, Number(item.product.stock) || 0);
      return item.selected && stock > 0;
    });
  }

  function getSelectedTotal() {
    return getSelectedCartItems().reduce(function (sum, item) {
      return sum + (Number(item.product.price) || 0) * item.qty;
    }, 0);
  }

  function getSelectedQty() {
    return getSelectedCartItems().reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function updateNav() {
    let count = 0;
    let total = 0;
    state.cart.forEach(function (item) {
      const product = getProductById(item.productId);
      count += item.qty;
      if (product) total += (Number(product.price) || 0) * item.qty;
    });

    const mobile = isMobileViewport();
    const expanded = !mobile && count > 0;
    if (els.dynamicIsland) {
      els.dynamicIsland.classList.toggle('is-expanded', expanded);
      if (!mobile) els.dynamicIsland.classList.remove('is-notice');
    }
    document.body.classList.toggle('nav-expanded', expanded);
    const noticeActive = mobile && !!els.dynamicIsland && els.dynamicIsland.classList.contains('is-notice');

    if (els.navCartCount) els.navCartCount.textContent = String(count);
    if (els.navCartTotal) els.navCartTotal.textContent = D.formatRupiah(total);
    if (els.navCartBadge) {
      els.navCartBadge.textContent = count > 99 ? '99+' : String(count);
      els.navCartBadge.classList.toggle('hidden', count === 0);
    }
    if (els.bottomNavCartBadge) {
      els.bottomNavCartBadge.textContent = count > 99 ? '99+' : String(count);
      els.bottomNavCartBadge.classList.toggle('hidden', count === 0);
    }
    if (els.islandExpand) els.islandExpand.setAttribute('aria-hidden', expanded || noticeActive ? 'false' : 'true');
    if (els.navCheckoutBtn) els.navCheckoutBtn.tabIndex = expanded ? 0 : -1;
    if (els.cartBtn) els.cartBtn.setAttribute('aria-label', count > 0 ? 'Buka keranjang, ' + count + ' item' : 'Buka keranjang');
    if (els.bottomNavCart) els.bottomNavCart.setAttribute('aria-label', count > 0 ? 'Buka keranjang, ' + count + ' item' : 'Buka keranjang');
  }

  function renderCart() {
    if (!els.cartItems) return;

    const detailed = getDetailedCart();
    const hasItems = detailed.length > 0;
    const totalQty = detailed.reduce(function (sum, item) { return sum + item.qty; }, 0);

    const selectAllRow = els.selectAllItems ? els.selectAllItems.closest('.select-all-row') : null;
    if (selectAllRow) selectAllRow.classList.toggle('hidden', !hasItems);

    if (els.cartItemSummary) els.cartItemSummary.textContent = totalQty + ' item';
    if (els.cartEmpty) els.cartEmpty.classList.toggle('hidden', hasItems);

    if (!hasItems) {
      els.cartItems.innerHTML = '';
    } else {
      els.cartItems.innerHTML = detailed.map(function (item) {
        const product = item.product;
        const stock = Math.max(0, Number(product.stock) || 0);
        const unavailable = stock <= 0;
        const name = D.escapeHtml(product.name);
        const image = D.escapeHtml(product.image || D.IMAGES.fallback);
        const id = D.escapeHtml(product.id);
        const checked = item.selected && !unavailable;

        return (
          '<div class="cart-item' + (unavailable ? ' is-unavailable' : '') + '">' +
            '<input type="checkbox" class="cart-check" data-id="' + id + '" aria-label="Pilih ' + name + '"' + (checked ? ' checked' : '') + (unavailable ? ' disabled' : '') + '>' +
            '<img class="cart-item-img" src="' + image + '" alt="' + name + '" width="60" height="60" loading="lazy" onerror="' + productImageFallback() + '">' +
            '<div class="cart-item-main">' +
              '<div class="cart-item-top">' +
                '<div class="min-w-0">' +
                  '<p class="cart-item-name">' + name + '</p>' +
                  '<p class="cart-item-price">' + D.formatRupiah(product.price) + ' / ' + D.escapeHtml(product.unit || 'pcs') + '</p>' +
                '</div>' +
              '</div>' +
              (unavailable ? '<p class="cart-unavailable-note">Stok habis — hapus item ini untuk lanjut checkout.</p>' : '') +
              '<div class="cart-item-actions">' +
                '<div class="qty-stepper" aria-label="Jumlah ' + name + '">' +
                  '<button type="button" class="qty-btn" data-action="dec" data-id="' + id + '" aria-label="Kurangi ' + name + '"' + ((unavailable || item.qty <= 1) ? ' disabled' : '') + '>' +
                    '<svg width="18" height="18" aria-hidden="true"><use href="#i-minus"></use></svg>' +
                  '</button>' +
                  '<span class="qty-value">' + item.qty + '</span>' +
                  '<button type="button" class="qty-btn" data-action="inc" data-id="' + id + '" aria-label="Tambah ' + name + '"' + ((unavailable || item.qty >= stock) ? ' disabled' : '') + '>' +
                    '<svg width="18" height="18" aria-hidden="true"><use href="#i-plus"></use></svg>' +
                  '</button>' +
                '</div>' +
                '<button type="button" class="cart-item-remove" data-action="remove" data-id="' + id + '" aria-label="Hapus ' + name + '">' +
                  '<svg width="20" height="20" aria-hidden="true"><use href="#i-trash"></use></svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    const selectable = detailed.filter(function (item) { return Number(item.product.stock) > 0; });
    const selectedItems = selectable.filter(function (item) { return item.selected; });
    const allSelected = selectable.length > 0 && selectedItems.length === selectable.length;

    if (els.selectAllItems) {
      els.selectAllItems.disabled = selectable.length === 0;
      els.selectAllItems.checked = allSelected;
      els.selectAllItems.indeterminate = selectedItems.length > 0 && !allSelected;
    }

    const selectedQty = getSelectedQty();
    const selectedTotal = getSelectedTotal();
    if (els.cartTotal) els.cartTotal.textContent = D.formatRupiah(selectedTotal);
    if (els.goCheckoutBtn) {
      els.goCheckoutBtn.disabled = selectedQty === 0;
      els.goCheckoutBtn.textContent = selectedQty > 0 ? 'Checkout (' + selectedQty + ')' : 'Checkout';
    }

    renderCheckoutState();
  }

  function renderCheckoutState() {
    if (!els.cartView || !els.checkoutView) return;
    const inCheckout = state.checkoutMode;

    els.cartView.classList.toggle('hidden', inCheckout);
    els.checkoutView.classList.toggle('hidden', !inCheckout);
    if (els.cartFooter) els.cartFooter.classList.toggle('hidden', inCheckout);
    if (els.cartBackBtn) els.cartBackBtn.classList.toggle('hidden', !inCheckout);
    if (els.cartTitle) els.cartTitle.textContent = inCheckout ? 'Checkout' : 'Pesanan Kamu';
    if (els.cartEyebrow) els.cartEyebrow.textContent = inCheckout ? 'Langkah terakhir' : 'Keranjang';

    if (inCheckout) {
      updateAddressVisibility();
      renderCheckoutSummary();
    }
  }

  function renderCheckoutSummary() {
    if (!els.checkoutSummary) return;
    const selected = getSelectedCartItems();
    if (!selected.length) {
      els.checkoutSummary.innerHTML = '<p class="muted">Tidak ada item terpilih.</p>';
      return;
    }
    const rows = selected.map(function (item) {
      return '<div class="checkout-summary-row"><span>' + D.escapeHtml(item.product.name) + ' × ' + item.qty + '</span><span>' + D.formatRupiah((Number(item.product.price) || 0) * item.qty) + '</span></div>';
    }).join('');
    const total = selected.reduce(function (sum, item) {
      return sum + (Number(item.product.price) || 0) * item.qty;
    }, 0);
    els.checkoutSummary.innerHTML = rows + '<div class="checkout-summary-total"><span>Total</span><span class="tabular">' + D.formatRupiah(total) + '</span></div>';
  }

  function getSelectedMethod() {
    const checked = document.querySelector('input[name="fulfillment"]:checked');
    return checked ? checked.value : 'pickup';
  }

  function updateAddressVisibility() {
    if (!els.addressField) return;
    const method = getSelectedMethod();
    const delivery = method === 'delivery';
    els.addressField.classList.toggle('hidden', !delivery);
    if (els.checkoutAddress) els.checkoutAddress.required = delivery;
  }

  function addToCart(productId) {
    const product = getProductById(productId);
    if (!product) return;
    const stock = Math.max(0, Number(product.stock) || 0);
    if (stock <= 0) {
      toast('Stok ' + product.name + ' sedang habis.', 'error');
      return;
    }

    const existing = getCartItem(productId);
    if (existing) {
      if (existing.qty >= stock) {
        toast('Stok ' + product.name + ' tersisa ' + stock + '.', 'error');
        return;
      }
      existing.qty += 1;
      existing.selected = true;
    } else {
      state.cart.push({ productId: productId, qty: 1, selected: true });
    }

    D.saveCart(state.cart);
    renderProducts();
    renderCart();
    updateNav();
    if (isMobileViewport()) {
      showIslandNotice('1 item ditambahkan');
    } else {
      toast(product.name + ' ditambahkan ke keranjang.', 'success', 1800);
    }
  }

  function changeQty(productId, delta) {
    const item = getCartItem(productId);
    const product = getProductById(productId);
    if (!item || !product) return;
    const stock = Math.max(0, Number(product.stock) || 0);
    if (stock <= 0) {
      toast('Stok ' + product.name + ' sedang habis.', 'error');
      return;
    }
    const nextQty = item.qty + delta;
    if (nextQty < 1) return;
    if (nextQty > stock) {
      toast('Stok ' + product.name + ' tersisa ' + stock + '.', 'error');
      return;
    }
    item.qty = nextQty;
    if (delta > 0) item.selected = true;
    D.saveCart(state.cart);
    renderProducts();
    renderCart();
    updateNav();
  }

  function removeCartItem(productId) {
    state.cart = state.cart.filter(function (item) { return item.productId !== productId; });
    D.saveCart(state.cart);
    renderProducts();
    renderCart();
    updateNav();
  }

  function toggleItem(productId, checked) {
    const item = getCartItem(productId);
    if (!item) return;
    item.selected = !!checked;
    D.saveCart(state.cart);
    renderCart();
  }

  function toggleAll(checked) {
    const detailed = getDetailedCart();
    detailed.forEach(function (entry) {
      const item = getCartItem(entry.productId);
      if (!item) return;
      const stock = Math.max(0, Number(entry.product.stock) || 0);
      item.selected = checked && stock > 0;
    });
    D.saveCart(state.cart);
    renderCart();
  }

  function openCart(goCheckout) {
    if (goCheckout) {
      state.products = D.getProducts();
      state.cart = D.getCart();
      reconcileCart(true);
      renderProducts();
      updateNav();
      const selected = getSelectedCartItems();
      if (!selected.length) {
        state.checkoutMode = false;
        renderCart();
        openSheet('cart');
        toast('Pilih minimal satu item untuk checkout.', 'error');
        return;
      }
      const invalid = selected.find(function (item) { return item.qty > Math.max(0, Number(item.product.stock) || 0); });
      if (invalid) {
        reconcileCart(true);
        renderProducts();
        renderCart();
        updateNav();
        openSheet('cart');
        toast('Stok ' + invalid.product.name + ' tidak mencukupi. Cek keranjang lagi.', 'error');
        return;
      }
      state.checkoutMode = true;
      prefillCheckout();
      hideCheckoutError();
      renderCart();
      openSheet('cart');
      return;
    }

    state.checkoutMode = false;
    renderCart();
    openSheet('cart');
  }

  function enterCheckout() {
    state.products = D.getProducts();
    state.cart = D.getCart();
    reconcileCart(true);
    renderProducts();
    renderCart();
    updateNav();

    const selected = getSelectedCartItems();
    if (!selected.length) {
      toast('Pilih minimal satu item untuk checkout.', 'error');
      return;
    }

    const invalid = selected.find(function (item) {
      return item.qty > Math.max(0, Number(item.product.stock) || 0);
    });
    if (invalid) {
      toast('Stok ' + invalid.product.name + ' tidak mencukupi. Jumlah sudah disesuaikan.', 'error');
      renderCart();
      return;
    }

    state.checkoutMode = true;
    prefillCheckout();
    hideCheckoutError();
    renderCart();

    const scroll = els.checkoutView ? els.checkoutView.closest('.sheet-scroll') : null;
    if (scroll) scroll.scrollTop = 0;
    window.setTimeout(function () {
      if (els.checkoutName) els.checkoutName.focus({ preventScroll: true });
    }, 120);
  }

  function backToCart() {
    state.checkoutMode = false;
    hideCheckoutError();
    renderCart();
  }

  function prefillCheckout() {
    const customer = D.getCustomer();
    if (els.checkoutName && !els.checkoutName.value && customer.name) els.checkoutName.value = customer.name;
    if (els.checkoutPhone && !els.checkoutPhone.value && customer.whatsapp) els.checkoutPhone.value = customer.whatsapp;
    updateAddressVisibility();
  }

  function setCheckoutError(message, focusEl) {
    if (!els.checkoutError) return;
    els.checkoutError.textContent = message;
    els.checkoutError.classList.remove('hidden');
    if (focusEl) focusEl.focus({ preventScroll: false });
  }

  function hideCheckoutError() {
    if (!els.checkoutError) return;
    els.checkoutError.textContent = '';
    els.checkoutError.classList.add('hidden');
  }

  function setCheckoutSubmitting(loading) {
    if (!els.checkoutSubmit) return;
    els.checkoutSubmit.disabled = loading;
    els.checkoutSubmit.innerHTML = loading ? 'Memproses pesanan...' : checkoutBtnDefaultHtml;
  }

  function handleCheckoutSubmit(event) {
    event.preventDefault();
    if (state.isSubmitting) return;

    state.isSubmitting = true;
    setCheckoutSubmitting(true);
    hideCheckoutError();

    function fail(message, focusEl) {
      state.isSubmitting = false;
      setCheckoutSubmitting(false);
      setCheckoutError(message, focusEl);
    }

    try {
      const name = els.checkoutName ? els.checkoutName.value.trim() : '';
      const phoneRaw = els.checkoutPhone ? els.checkoutPhone.value.trim() : '';
      const method = getSelectedMethod();
      const address = els.checkoutAddress ? els.checkoutAddress.value.trim() : '';
      const note = els.checkoutNote ? els.checkoutNote.value.trim() : '';

      if (name.length < 2) {
        fail('Nama pemesan minimal 2 karakter.', els.checkoutName);
        return;
      }
      if (!D.isValidWhatsApp(phoneRaw)) {
        fail('Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx atau 628xxxxxxxxxx (hanya angka).', els.checkoutPhone);
        return;
      }
      if (method === 'delivery' && address.length < 5) {
        fail('Alamat pengiriman wajib diisi jika memilih Antar / Kirim.', els.checkoutAddress);
        return;
      }

      const selected = getSelectedCartItems();
      if (!selected.length) {
        fail('Tidak ada item terpilih. Kembali ke keranjang dan pilih minimal satu item.');
        return;
      }

      const latestProducts = D.getProducts();
      const latestOrders = D.getOrders();
      const latestById = new Map();
      latestProducts.forEach(function (product) { latestById.set(product.id, product); });

      const orderItems = [];
      for (let i = 0; i < selected.length; i += 1) {
        const entry = selected[i];
        const latestProduct = latestById.get(entry.productId);
        if (!latestProduct) {
          fail('Produk ' + entry.product.name + ' sudah tidak tersedia. Keranjang akan diperbarui.');
          state.products = latestProducts;
          refreshFromStorage();
          reconcileCart(true);
          renderAll();
          return;
        }
        const stock = Math.max(0, Number(latestProduct.stock) || 0);
        if (entry.qty > stock) {
          fail('Stok ' + latestProduct.name + ' tersisa ' + stock + '. Jumlah di keranjang sudah disesuaikan.');
          state.products = latestProducts;
          refreshFromStorage();
          reconcileCart(true);
          renderAll();
          return;
        }
        const price = Math.max(0, Number(latestProduct.price) || 0);
        orderItems.push({
          productId: latestProduct.id,
          name: latestProduct.name,
          price: price,
          qty: entry.qty,
          unit: latestProduct.unit || 'pcs',
          subtotal: price * entry.qty
        });
      }

      const normalizedPhone = D.normalizeWhatsApp(phoneRaw);
      const total = orderItems.reduce(function (sum, item) { return sum + item.subtotal; }, 0);
      const orderId = D.generateOrderId(latestOrders);
      const now = new Date().toISOString();
      const order = {
        id: orderId,
        createdAt: now,
        updatedAt: now,
        status: 'pending',
        customer: {
          name: name,
          whatsapp: normalizedPhone,
          whatsappRaw: phoneRaw,
          method: method,
          address: method === 'delivery' ? address : '',
          note: note
        },
        items: orderItems,
        itemCount: orderItems.reduce(function (sum, item) { return sum + item.qty; }, 0),
        total: total
      };

      const selectedIds = new Set(orderItems.map(function (item) { return item.productId; }));
      const oldProducts = latestProducts.map(function (product) { return Object.assign({}, product); });
      const newProducts = latestProducts.map(function (product) {
        const line = orderItems.find(function (item) { return item.productId === product.id; });
        if (!line) return Object.assign({}, product);
        return Object.assign({}, product, { stock: Math.max(0, (Number(product.stock) || 0) - line.qty) });
      });
      const oldOrders = latestOrders.slice();
      const newOrders = latestOrders.concat([order]);
      const newCart = state.cart.filter(function (item) { return !selectedIds.has(item.productId); });

      const productsSaved = D.saveProducts(newProducts);
      const ordersSaved = D.saveOrders(newOrders);

      if (!productsSaved || !ordersSaved) {
        D.saveProducts(oldProducts);
        D.saveOrders(oldOrders);
        D.saveCart(state.cart);
        fail('Gagal menyimpan pesanan ke penyimpanan lokal. Coba lagi atau hubungi admin via WhatsApp.');
        return;
      }

      D.saveCart(newCart);
      D.saveCustomer({ name: name, whatsapp: normalizedPhone });

      state.products = newProducts;
      state.orders = newOrders;
      state.cart = newCart;
      state.checkoutMode = false;

      const methodLabel = method === 'delivery' ? 'Antar / Kirim' : 'Ambil di Toko';
      const lines = [];
      lines.push('Halo ' + D.STORE.name + ', saya ingin konfirmasi pesanan.');
      lines.push('');
      lines.push('*ID Pesanan:* ' + order.id);
      lines.push('*Nama:* ' + name);
      lines.push('*No. WhatsApp:* ' + normalizedPhone);
      lines.push('*Metode:* ' + methodLabel);
      if (method === 'delivery') lines.push('*Alamat:* ' + address);
      if (note) lines.push('*Catatan:* ' + note);
      lines.push('');
      lines.push('*Detail Pesanan:*');
      orderItems.forEach(function (item, index) {
        lines.push((index + 1) + '. ' + item.name + ' x' + item.qty + ' = ' + D.formatRupiah(item.subtotal));
      });
      lines.push('');
      lines.push('*Total:* ' + D.formatRupiah(total));
      lines.push('');
      lines.push('Mohon konfirmasi ketersediaan dan estimasi pengerjaan. Terima kasih!');
      const waUrl = D.buildWhatsAppUrl(D.STORE.whatsapp, lines.join('\n'));

      if (els.checkoutView) els.checkoutView.reset();
      hideCheckoutError();
      setCheckoutSubmitting(false);
      state.isSubmitting = false;

      renderAll();
      closeSheet('cart');
      showSuccess(order, waUrl);

      try {
        window.open(waUrl, '_blank');
      } catch (openError) {
        // Popup bisa diblokir; modal sukses tetap menyediakan tombol buka WhatsApp.
      }
    } catch (error) {
      console.error('Checkout error:', error);
      fail('Terjadi kesalahan saat memproses pesanan. Silakan coba lagi.');
    } finally {
      if (state.isSubmitting) {
        state.isSubmitting = false;
        setCheckoutSubmitting(false);
      }
    }
  }

  function renderHistory() {
    if (!els.historyList) return;
    const orders = state.orders.slice().sort(function (a, b) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    if (!orders.length) {
      els.historyList.innerHTML = '';
      if (els.historyEmpty) els.historyEmpty.classList.remove('hidden');
      return;
    }
    if (els.historyEmpty) els.historyEmpty.classList.add('hidden');

    els.historyList.innerHTML = orders.map(function (order) {
      const meta = D.getStatusMeta(order.status);
      const methodLabel = order.customer && order.customer.method === 'delivery' ? 'Antar / Kirim' : 'Ambil di Toko';
      const items = Array.isArray(order.items) ? order.items : [];
      const itemRows = items.map(function (item) {
        return '<div class="history-item-row"><span>' + D.escapeHtml(item.name) + ' × ' + item.qty + '</span><span>' + D.formatRupiah(item.subtotal) + '</span></div>';
      }).join('');

      return (
        '<article class="history-card">' +
          '<div class="history-head">' +
            '<div class="min-w-0"><p class="history-id">' + D.escapeHtml(order.id) + '</p><p class="history-date">' + D.escapeHtml(D.formatDateTime(order.createdAt)) + '</p></div>' +
            '<span class="badge ' + meta.badge + '">' + D.escapeHtml(meta.label) + '</span>' +
          '</div>' +
          '<div class="history-items">' + itemRows + '</div>' +
          '<div class="history-foot">' +
            '<span class="history-meta">' + methodLabel + (order.customer && order.customer.name ? ' · ' + D.escapeHtml(order.customer.name) : '') + '</span>' +
            '<span class="history-total">' + D.formatRupiah(order.total) + '</span>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function openHistory() {
    state.orders = D.getOrders();
    renderHistory();
    openSheet('history');
  }

  function openSheet(name) {
    const sheet = name === 'cart' ? els.cartSheet : els.historySheet;
    if (!sheet) return;
    state.lastFocus = document.activeElement;

    if (name === 'cart' && els.historySheet) {
      els.historySheet.classList.remove('open');
      els.historySheet.setAttribute('aria-hidden', 'true');
    }
    if (name === 'history' && els.cartSheet) {
      els.cartSheet.classList.remove('open');
      els.cartSheet.setAttribute('aria-hidden', 'true');
    }

    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    state.activeSheet = name;
    syncBodyLock();

    window.setTimeout(function () {
      let target = null;
      if (name === 'cart') target = state.checkoutMode ? els.checkoutName : els.cartCloseBtn;
      if (name === 'history') target = els.historyCloseBtn;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }, 60);
  }

  function closeSheet(name) {
    const sheet = name === 'cart' ? els.cartSheet : els.historySheet;
    if (!sheet) return;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    if (name === 'cart') {
      state.checkoutMode = false;
      hideCheckoutError();
    }
    if (state.activeSheet === name) state.activeSheet = null;
    syncBodyLock();
    restoreFocusIfIdle();
  }

  function showSuccess(order, waUrl) {
    if (!els.successModal) return;
    state.lastFocus = document.activeElement;
    if (els.successOrderId) els.successOrderId.textContent = order.id;
    if (els.successWaLink) els.successWaLink.href = waUrl;
    els.successModal.classList.add('open');
    els.successModal.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    window.setTimeout(function () {
      if (els.successWaLink) els.successWaLink.focus({ preventScroll: true });
    }, 80);
  }

  function closeSuccess() {
    if (!els.successModal) return;
    els.successModal.classList.remove('open');
    els.successModal.setAttribute('aria-hidden', 'true');
    syncBodyLock();
    restoreFocusIfIdle();
  }

  function isAnyOverlayOpen() {
    return [els.cartSheet, els.historySheet, els.successModal].some(function (el) {
      return !!el && el.classList.contains('open');
    });
  }

  function syncBodyLock() {
    document.body.classList.toggle('no-scroll', isAnyOverlayOpen());
  }

  function restoreFocusIfIdle() {
    if (isAnyOverlayOpen()) return;
    if (state.lastFocus && typeof state.lastFocus.focus === 'function' && document.contains(state.lastFocus)) {
      try {
        state.lastFocus.focus({ preventScroll: true });
      } catch (error) {
        // Abaikan jika elemen tidak lagi bisa difokuskan.
      }
    }
    state.lastFocus = null;
  }

  function scrollToMenu() {
    window.setTimeout(function () {
      const menu = document.getElementById('menu');
      if (menu) menu.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  function showIslandNotice(message) {
    if (!isMobileViewport() || !els.dynamicIsland || !els.islandNotice) return;
    if (islandNoticeTimer) window.clearTimeout(islandNoticeTimer);
    els.islandNotice.textContent = message;
    els.dynamicIsland.classList.add('is-notice');
    if (els.islandExpand) els.islandExpand.setAttribute('aria-hidden', 'false');
    islandNoticeTimer = window.setTimeout(function () {
      if (els.dynamicIsland) els.dynamicIsland.classList.remove('is-notice');
      islandNoticeTimer = null;
      updateNav();
    }, 1800);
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
