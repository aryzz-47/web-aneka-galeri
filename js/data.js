(function () {
  'use strict';

  const STORE = {
    name: 'Aneka Galeri',
    tagline: 'Percetakan & Fotocopy Lengkap',
    whatsapp: '6285293250165',
    whatsappDisplay: '0852-9325-0165',
    hoursLabel: '08.00 - 22.00 WIB',
    openHour: 8,
    closeHour: 22,
    timezone: 'Asia/Jakarta',
    mapsUrl: 'https://maps.app.goo.gl/Tn3Ey1FtyTjWMMELA',
    mapsEmbed: 'https://www.google.com/maps?q=Aneka%20Galeri%20Percetakan%20Fotocopy&output=embed',
    address: 'Aneka Galeri — Percetakan & Fotocopy Lengkap',
    addressNote: 'Buka Google Maps untuk titik lokasi, rute, dan alamat lengkap terbaru.'
  };

  // ============================================================
  // SEMUA PATH GAMBAR ADA DI SINI.
  // Saat foto asli sudah siap, cukup ganti path di bawah
  // (contoh: 'assets/images/hero.jpg') atau ganti file SVG-nya.
  // ============================================================
  const IMAGES = {
    hero: 'assets/images/hero.svg',            // GANTI DENGAN FOTO ASLI: 'assets/images/hero.jpg'
    logo: 'assets/images/favicon.svg',         // GANTI DENGAN LOGO ASLI: 'assets/images/logo.png'
    fallback: 'assets/images/fallback.svg',    // fallback jika gambar gagal dimuat
    products: {
      undanganSoftcover: 'assets/images/undangan-softcover.svg',   // GANTI DENGAN FOTO ASLI: 'assets/images/undangan-softcover.jpg'
      undanganHardcover: 'assets/images/undangan-hardcover.svg',   // GANTI DENGAN FOTO ASLI: 'assets/images/undangan-hardcover.jpg'
      undanganSyukuran: 'assets/images/undangan-syukuran.svg',     // GANTI DENGAN FOTO ASLI: 'assets/images/undangan-syukuran.jpg'
      kartuUcapan: 'assets/images/kartu-ucapan.svg',               // GANTI DENGAN FOTO ASLI: 'assets/images/kartu-ucapan.jpg'
      foto2r: 'assets/images/foto-2r.svg',                         // GANTI DENGAN FOTO ASLI: 'assets/images/foto-2r.jpg'
      foto10r: 'assets/images/foto-10r.svg',                       // GANTI DENGAN FOTO ASLI: 'assets/images/foto-10r.jpg'
      pasFoto: 'assets/images/pas-foto.svg',                       // GANTI DENGAN FOTO ASLI: 'assets/images/pas-foto.jpg'
      fotocopy: 'assets/images/fotocopy.svg',                      // GANTI DENGAN FOTO ASLI: 'assets/images/fotocopy.jpg'
      printWarna: 'assets/images/print-warna.svg',                 // GANTI DENGAN FOTO ASLI: 'assets/images/print-warna.jpg'
      jilid: 'assets/images/jilid.svg',                            // GANTI DENGAN FOTO ASLI: 'assets/images/jilid.jpg'
      banner: 'assets/images/banner.svg',                          // GANTI DENGAN FOTO ASLI: 'assets/images/banner.jpg'
      stiker: 'assets/images/stiker.svg',                          // GANTI DENGAN FOTO ASLI: 'assets/images/stiker.jpg'
      laminating: 'assets/images/laminating.svg'                   // GANTI DENGAN FOTO ASLI: 'assets/images/laminating.jpg'
    },
    reviews: {
      rina: 'assets/images/avatar-1.svg',      // GANTI DENGAN FOTO ASLI: 'assets/images/review-rina.jpg'
      dimas: 'assets/images/avatar-2.svg',     // GANTI DENGAN FOTO ASLI: 'assets/images/review-dimas.jpg'
      sari: 'assets/images/avatar-3.svg'       // GANTI DENGAN FOTO ASLI: 'assets/images/review-sari.jpg'
    }
  };

  const CATEGORIES = [
    { id: 'semua', label: 'Semua' },
    { id: 'undangan', label: 'Undangan & Acara' },
    { id: 'foto', label: 'Cetak Foto' },
    { id: 'dokumen', label: 'Fotocopy & Dokumen' },
    { id: 'lainnya', label: 'Lainnya' }
  ];

  const SEED_PRODUCTS = [
    {
      id: 'undangan-nikah-softcover',
      name: 'Undangan Nikah Softcover',
      category: 'undangan',
      price: 3500,
      unit: 'pcs',
      stock: 120,
      image: IMAGES.products.undanganSoftcover,
      description: 'Undangan elegan kertas art paper, bisa custom nama, tanggal, dan teks acara.'
    },
    {
      id: 'undangan-nikah-hardcover',
      name: 'Undangan Nikah Hardcover',
      category: 'undangan',
      price: 7500,
      unit: 'pcs',
      stock: 60,
      image: IMAGES.products.undanganHardcover,
      description: 'Hardcover premium dengan aksen gold, kesan mewah untuk hari spesial.'
    },
    {
      id: 'undangan-khitan-syukuran',
      name: 'Undangan Khitan / Syukuran',
      category: 'undangan',
      price: 3000,
      unit: 'pcs',
      stock: 80,
      image: IMAGES.products.undanganSyukuran,
      description: 'Desain islami clean untuk khitan, aqiqah, dan syukuran keluarga.'
    },
    {
      id: 'kartu-ucapan-aqiqah',
      name: 'Kartu Ucapan / Aqiqah',
      category: 'undangan',
      price: 2500,
      unit: 'pcs',
      stock: 50,
      image: IMAGES.products.kartuUcapan,
      description: 'Kartu ucapan custom dengan amplop, cocok untuk aqiqah dan momen spesial.'
    },
    {
      id: 'cetak-foto-2r-3r-4r',
      name: 'Cetak Foto 2R / 3R / 4R (Glossy)',
      category: 'foto',
      price: 2500,
      unit: 'lembar',
      stock: 200,
      image: IMAGES.products.foto2r,
      description: 'Cetak foto glossy tajam, warna natural, cocok untuk album dan kenangan.'
    },
    {
      id: 'cetak-foto-10r-12r-bingkai',
      name: 'Cetak Foto 10R / 12R + Bingkai',
      category: 'foto',
      price: 45000,
      unit: 'pcs',
      stock: 4,
      image: IMAGES.products.foto10r,
      description: 'Cetak foto besar plus bingkai rapi, siap dipajang di rumah atau kantor.'
    },
    {
      id: 'pas-foto',
      name: 'Pas Foto (3x4 / 4x6)',
      category: 'foto',
      price: 15000,
      unit: 'set',
      stock: 40,
      image: IMAGES.products.pasFoto,
      description: 'Pas foto latar merah atau biru, ukuran 3x4 dan 4x6, hasil cetak rapi.'
    },
    {
      id: 'fotocopy-a4-f4',
      name: 'Fotocopy A4 / F4 (Hitam Putih)',
      category: 'dokumen',
      price: 300,
      unit: 'lembar',
      stock: 500,
      image: IMAGES.products.fotocopy,
      description: 'Fotocopy hitam putih cepat dan jelas untuk kebutuhan harian.'
    },
    {
      id: 'print-warna-a4-f4',
      name: 'Print Warna A4 / F4',
      category: 'dokumen',
      price: 2000,
      unit: 'lembar',
      stock: 150,
      image: IMAGES.products.printWarna,
      description: 'Print warna tajam untuk tugas, brosur, dan dokumen presentasi.'
    },
    {
      id: 'jilid-lakban-spiral',
      name: 'Jilid Lakban / Spiral',
      category: 'dokumen',
      price: 8000,
      unit: 'buku',
      stock: 25,
      image: IMAGES.products.jilid,
      description: 'Jilid rapi dengan lakban atau spiral, cocok untuk laporan dan skripsi.'
    },
    {
      id: 'banner-spanduk',
      name: 'Cetak Banner / Spanduk',
      category: 'lainnya',
      price: 25000,
      unit: 'meter',
      stock: 3,
      image: IMAGES.products.banner,
      description: 'Banner warna tajam, bahan flexi, siap pakai untuk promosi dan acara.'
    },
    {
      id: 'stiker-vinyl-cromo',
      name: 'Stiker Vinyl / Cromo',
      category: 'lainnya',
      price: 12000,
      unit: 'lembar',
      stock: 0,
      image: IMAGES.products.stiker,
      description: 'Stiker custom vinyl atau cromo, tahan air, cocok untuk label produk.'
    },
    {
      id: 'laminating-a4-f4',
      name: 'Laminating A4 / F4',
      category: 'lainnya',
      price: 6000,
      unit: 'lembar',
      stock: 30,
      image: IMAGES.products.laminating,
      description: 'Laminating glossy agar dokumen lebih awet dan tahan lipat.'
    }
  ];

  const REVIEWS = [
    {
      name: 'Rina Putri',
      avatar: IMAGES.reviews.rina,
      rating: 5,
      time: '2 minggu lalu',
      text: 'Undangan nikahnya rapi banget dan hasilnya sesuai contoh. Prosesnya cepat, adminnya ramah. Recommended!'
    },
    {
      name: 'Dimas Pratama',
      avatar: IMAGES.reviews.dimas,
      rating: 5,
      time: '1 bulan lalu',
      text: 'Print warna dan jilid skripsi di sini hasilnya bersih. Harga masuk akal, pengerjaan juga cepat.'
    },
    {
      name: 'Sari Wulandari',
      avatar: IMAGES.reviews.sari,
      rating: 4,
      time: '1 bulan lalu',
      text: 'Cetak foto 10R plus bingkainya bagus. Warna fotonya natural dan packingnya aman.'
    },
    {
      name: 'Budi Santoso',
      avatar: IMAGES.reviews.dimas,
      rating: 5,
      time: '2 bulan lalu',
      text: 'Fotocopy dan laminating langganan di sini. Tempatnya nyaman, pelayanannya cepat dan ramah.'
    }
  ];

  const KEYS = {
    products: 'ag_products_v1',
    orders: 'ag_orders_v1',
    cart: 'ag_cart_v1',
    customer: 'ag_customer_v1',
    pin: 'ag_admin_pin_v1'
  };

  const STATUS_META = {
    pending: {
      label: 'Menunggu Konfirmasi',
      badge: 'badge-pending',
      next: 'processing',
      nextLabel: 'Konfirmasi Pesanan'
    },
    processing: {
      label: 'Diproses',
      badge: 'badge-processing',
      next: 'shipped',
      nextLabel: 'Tandai Dikirim'
    },
    shipped: {
      label: 'Dikirim',
      badge: 'badge-shipped',
      next: 'received',
      nextLabel: 'Tandai Diterima'
    },
    received: {
      label: 'Diterima',
      badge: 'badge-received',
      next: null,
      nextLabel: ''
    },
    cancelled: {
      label: 'Dibatalkan',
      badge: 'badge-cancelled',
      next: null,
      nextLabel: ''
    }
  };

  const STATUS_ORDER = ['pending', 'processing', 'shipped', 'received', 'cancelled'];

  let storageAvailable = false;
  try {
    const probe = '__ag_storage_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    storageAvailable = true;
  } catch (error) {
    storageAvailable = false;
  }

  const memoryStore = new Map();

  function readRaw(key) {
    try {
      if (storageAvailable) return localStorage.getItem(key);
    } catch (error) {
      storageAvailable = false;
    }
    return memoryStore.has(key) ? memoryStore.get(key) : null;
  }

  function writeRaw(key, value) {
    memoryStore.set(key, value);
    try {
      if (storageAvailable) {
        localStorage.setItem(key, value);
        return true;
      }
    } catch (error) {
      storageAvailable = false;
    }
    return false;
  }

  function readJSON(key, fallback) {
    const raw = readRaw(key);
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      return writeRaw(key, JSON.stringify(value));
    } catch (error) {
      return false;
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getProducts() {
    const stored = readJSON(KEYS.products, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      const seeded = clone(SEED_PRODUCTS);
      writeJSON(KEYS.products, seeded);
      return seeded;
    }
    return stored;
  }

  function saveProducts(products) {
    return writeJSON(KEYS.products, Array.isArray(products) ? products : []);
  }

  function getOrders() {
    const stored = readJSON(KEYS.orders, null);
    return Array.isArray(stored) ? stored : [];
  }

  function saveOrders(orders) {
    return writeJSON(KEYS.orders, Array.isArray(orders) ? orders : []);
  }

  function getCart() {
    const stored = readJSON(KEYS.cart, null);
    return Array.isArray(stored) ? stored : [];
  }

  function saveCart(cart) {
    return writeJSON(KEYS.cart, Array.isArray(cart) ? cart : []);
  }

  function getCustomer() {
    const stored = readJSON(KEYS.customer, null);
    return stored && typeof stored === 'object' ? stored : { name: '', whatsapp: '' };
  }

  function saveCustomer(customer) {
    return writeJSON(KEYS.customer, customer || {});
  }

  function getAdminPin() {
    const pin = readRaw(KEYS.pin);
    return pin && /^\d{3,8}$/.test(pin) ? pin : '1234';
  }

  function setAdminPin(pin) {
    const clean = String(pin || '').replace(/\D/g, '');
    if (!/^\d{3,8}$/.test(clean)) return false;
    return writeRaw(KEYS.pin, clean);
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return '0';
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(number);
  }

  function formatRupiah(value) {
    return 'Rp' + formatNumber(value);
  }

  function formatDateTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '-';
    try {
      const text = new Intl.DateTimeFormat('id-ID', {
        timeZone: STORE.timezone,
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(date);
      return text + ' WIB';
    } catch (error) {
      return date.toLocaleString('id-ID');
    }
  }

  function formatDateShort(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '-';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        timeZone: STORE.timezone,
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(date);
    } catch (error) {
      return date.toLocaleDateString('id-ID');
    }
  }

  function escapeHtml(value) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (char) {
      return map[char];
    });
  }

  function normalizeWhatsApp(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('0') === 0) digits = '62' + digits.slice(1);
    if (digits.indexOf('8') === 0) digits = '62' + digits;
    return digits;
  }

  function isValidWhatsApp(value) {
    const normalized = normalizeWhatsApp(value);
    return /^62\d{8,13}$/.test(normalized);
  }

  function buildWhatsAppUrl(phone, message) {
    const normalized = normalizeWhatsApp(phone) || STORE.whatsapp;
    return 'https://wa.me/' + normalized + '?text=' + encodeURIComponent(String(message || ''));
  }

  function getWibParts(date) {
    const source = date instanceof Date ? date : new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: STORE.timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(source);
      let hour = 0;
      let minute = 0;
      parts.forEach(function (part) {
        if (part.type === 'hour') hour = parseInt(part.value, 10) % 24;
        if (part.type === 'minute') minute = parseInt(part.value, 10);
      });
      return { hour: hour, minute: minute };
    } catch (error) {
      return { hour: source.getHours(), minute: source.getMinutes() };
    }
  }

  function getWibYmd(date) {
    const source = date instanceof Date ? date : new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: STORE.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(source);
      let year = '';
      let month = '';
      let day = '';
      parts.forEach(function (part) {
        if (part.type === 'year') year = part.value;
        if (part.type === 'month') month = part.value;
        if (part.type === 'day') day = part.value;
      });
      return year + month + day;
    } catch (error) {
      const now = source;
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return '' + year + month + day;
    }
  }

  function getStoreStatus(date) {
    const parts = getWibParts(date);
    const minutes = parts.hour * 60 + parts.minute;
    const openMinutes = STORE.openHour * 60;
    const closeMinutes = STORE.closeHour * 60;
    const isOpen = minutes >= openMinutes && minutes < closeMinutes;
    const clock = String(parts.hour).padStart(2, '0') + '.' + String(parts.minute).padStart(2, '0');
    return {
      open: isOpen,
      label: isOpen ? 'Buka' : 'Tutup',
      clock: clock + ' WIB',
      note: isOpen ? 'Tutup pukul 22.00 WIB' : 'Buka pukul 08.00 WIB',
      hoursLabel: STORE.hoursLabel
    };
  }

  function generateOrderId(orders) {
    const prefix = 'AG-' + getWibYmd(new Date()) + '-';
    const list = Array.isArray(orders) ? orders : [];
    let max = 0;
    list.forEach(function (order) {
      const id = String(order && order.id ? order.id : '');
      if (id.indexOf(prefix) === 0) {
        const number = parseInt(id.slice(prefix.length), 10);
        if (Number.isFinite(number) && number > max) max = number;
      }
    });
    return prefix + String(max + 1).padStart(3, '0');
  }

  function makeId(prefix) {
    return String(prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function getStatusMeta(status) {
    return STATUS_META[status] || STATUS_META.pending;
  }

  window.AGData = {
    STORE: STORE,
    IMAGES: IMAGES,
    CATEGORIES: CATEGORIES,
    REVIEWS: REVIEWS,
    KEYS: KEYS,
    STATUS_META: STATUS_META,
    STATUS_ORDER: STATUS_ORDER,
    storageAvailable: storageAvailable,
    formatNumber: formatNumber,
    formatRupiah: formatRupiah,
    formatDateTime: formatDateTime,
    formatDateShort: formatDateShort,
    escapeHtml: escapeHtml,
    normalizeWhatsApp: normalizeWhatsApp,
    isValidWhatsApp: isValidWhatsApp,
    buildWhatsAppUrl: buildWhatsAppUrl,
    getWibParts: getWibParts,
    getStoreStatus: getStoreStatus,
    generateOrderId: generateOrderId,
    makeId: makeId,
    getStatusMeta: getStatusMeta,
    getProducts: getProducts,
    saveProducts: saveProducts,
    getOrders: getOrders,
    saveOrders: saveOrders,
    getCart: getCart,
    saveCart: saveCart,
    getCustomer: getCustomer,
    saveCustomer: saveCustomer,
    getAdminPin: getAdminPin,
    setAdminPin: setAdminPin
  };
})();
