// Dough Re Mi - Complete Bakery Logic, Modular Cart, Separate Admin/Menu Pages, 3-Min Cancellation & Professional Scroll Reveal Effects

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDWabbsb4gFaVdfLwcfSdHhCfPSQtz4h9M",
    authDomain: "dough-re-mi-bakery-52479.firebaseapp.com",
    projectId: "dough-re-mi-bakery-52479",
    storageBucket: "dough-re-mi-bakery-52479.firebasestorage.app",
    messagingSenderId: "597423016144",
    appId: "1:597423016144:web:03d92ae6d9893b3a6d36d5",
    measurementId: "G-BPV8K7MV04"
};

let app, db;
try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  console.log("Firebase Firestore initialized successfully!");
} catch (e) {
  console.warn("Firebase initialization warning:", e);
}

// Global Application State
let cart = JSON.parse(localStorage.getItem('doughremi_cart')) || [];
let orders = JSON.parse(localStorage.getItem('doughremi_orders')) || [];
let isAudioPlaying = false;

// 3 Minutes in Milliseconds for Order Cancellation Limit
const CANCELLATION_LIMIT_MS = 3 * 60 * 1000;

// Hero Background Images (Cheese Muffin, Chocolate Banana Cake, Chocolate Cookies)
const heroBackgrounds = [
  { img: 'muffins.jpg', title: 'Cheese Muffin', categoryIndex: 0 },
  { img: 'chocoloaf.jpg', title: 'Chocolate Banana Bread', categoryIndex: 1 },
  { img: 'cookies.jpg', title: 'Chocolate Cookies', categoryIndex: 2 }
];
let currentHeroBgIndex = 0;
let activeLayer = 1;

// White Showcase Data (Exactly 3 Items: Cheese Muffin, Chocolate Loaf, Gooey Cookie)
const whiteShowcaseData = [
  { title: 'CHEESE MUFFIN', price: '₱35', img: 'muffins.jpg' },
  { title: 'CHOCOLATE BANANA BREAD', price: '₱45', img: 'chocoloaf.jpg' },
  { title: 'GOURMET GOOEY COOKIE', price: '₱40', img: 'cookies.jpg' }
];
let currentWhiteIndex = 0;

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileMenu();
  initCartDrawer();
  initOrderForm();
  initMenuFiltersAndSearch();
  initAdminPage();
  initScrollObserver();
  listenToFirestoreOrders();
  renderCart();
  renderWhiteShowcase();
  renderCustomerOrdersTracker();
  setHeroBackground(0);

  // Automatic Rotating Background Image Loop (Every 5 SECONDS)
  setInterval(() => {
    currentHeroBgIndex = (currentHeroBgIndex + 1) % heroBackgrounds.length;
    setHeroBackground(currentHeroBgIndex);
  }, 5000);

  // 1-Second Interval Loop for Live Cancellation Timers & Status Updates
  setInterval(() => {
    renderCustomerOrdersTracker();
    if (document.getElementById('admin-orders-table-body')) {
      renderAdminDashboard();
    }
  }, 1000);
});

// Professional Scroll Reveal Observer
function initScrollObserver() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.white-showcase-layout, .food-card, .white-menu-left, .white-menu-right, .admin-stat-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(25px)';
    el.style.transition = 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
    observer.observe(el);
  });
}

// Dual-layer smooth fade opacity transition handler
export function setHeroBackground(index) {
  currentHeroBgIndex = index;

  const layer1 = document.getElementById('hero-bg-layer-1');
  const layer2 = document.getElementById('hero-bg-layer-2');

  if (layer1 && layer2) {
    const nextImg = heroBackgrounds[index].img;

    if (activeLayer === 1) {
      layer2.style.backgroundImage = `url('${nextImg}')`;
      layer2.classList.add('active');
      layer1.classList.remove('active');
      activeLayer = 2;
    } else {
      layer1.style.backgroundImage = `url('${nextImg}')`;
      layer1.classList.add('active');
      layer2.classList.remove('active');
      activeLayer = 1;
    }
  }

  // Sync category chips active state
  document.querySelectorAll('.hero-chip').forEach((chip, i) => {
    if (i === index) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });

  // Also sync white showcase section
  setWhiteShowcaseItem(index);
}

// Realtime Firestore Listener
function listenToFirestoreOrders() {
  if (!db) return;
  try {
    onSnapshot(collection(db, "orders"), (snapshot) => {
      const remoteOrders = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        const createdMs = data.createdAt ? (data.createdAt.seconds ? data.createdAt.seconds * 1000 : new Date(data.createdAt).getTime()) : Date.now();
        
        let formattedItems = '';
        if (Array.isArray(data.items)) {
          formattedItems = data.items.map(i => `${i.name || i.title || 'Bakery Item'} (x${i.qty || 1})`).join(', ');
        } else if (typeof data.items === 'string') {
          formattedItems = data.items;
        } else {
          formattedItems = 'Bakery Items';
        }

        remoteOrders.push({
          id: docSnap.id.substring(0, 8).toUpperCase(),
          docId: docSnap.id,
          name: data.customerName || data.name || 'Customer',
          email: data.email || 'N/A',
          phone: data.phone || 'N/A',
          type: data.address || data.type || 'Store Pickup',
          date: data.date || 'Today',
          items: formattedItems,
          total: data.total || 0,
          status: data.status || 'Pending',
          createdAt: createdMs,
          timestamp: new Date(createdMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
      });

      if (remoteOrders.length > 0) {
        const map = new Map();
        remoteOrders.forEach(o => map.set(o.id, o));
        orders.forEach(o => {
          if (!map.has(o.id)) map.set(o.id, o);
        });

        orders = Array.from(map.values());
        saveOrdersToLocal();
        renderCustomerOrdersTracker();
        renderAdminDashboard();
      }
    });
  } catch (err) {
    console.warn("Firestore listener fallback to localStorage:", err);
  }
}

// Storage Helpers
function saveCartToLocal() {
  localStorage.setItem('doughremi_cart', JSON.stringify(cart));
}

function saveOrdersToLocal() {
  localStorage.setItem('doughremi_orders', JSON.stringify(orders));
}

// Navigation & Mobile Menu
function initHeaderScroll() {
  const header = document.getElementById('header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }
}

function initMobileMenu() {
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
    });
  }
}

// White Showcase Section Interactivity (3 Core Items)
export function renderWhiteShowcase() {
  const titleEl = document.getElementById('white-showcase-title');
  const priceEl = document.getElementById('white-showcase-price');
  const imgEl = document.getElementById('white-showcase-img');

  if (!titleEl || !priceEl || !imgEl) return;

  const current = whiteShowcaseData[currentWhiteIndex];
  titleEl.textContent = current.title;
  priceEl.textContent = current.price;
  imgEl.src = current.img;
  imgEl.alt = current.title;

  document.querySelectorAll('.white-cat-item').forEach((item, idx) => {
    if (idx === currentWhiteIndex) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  document.querySelectorAll('.white-thumb-card').forEach((card, idx) => {
    if (idx === currentWhiteIndex) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });
}

export function setWhiteShowcaseItem(index) {
  if (index >= 0 && index < whiteShowcaseData.length) {
    currentWhiteIndex = index;
    renderWhiteShowcase();
    setHeroBackground(index);
  }
}

export function nextWhiteShowcaseItem() {
  currentWhiteIndex = (currentWhiteIndex + 1) % whiteShowcaseData.length;
  renderWhiteShowcase();
  setHeroBackground(currentWhiteIndex);
}

export function prevWhiteShowcaseItem() {
  currentWhiteIndex = (currentWhiteIndex - 1 + whiteShowcaseData.length) % whiteShowcaseData.length;
  renderWhiteShowcase();
  setHeroBackground(currentWhiteIndex);
}

// Audio Player Simulator
export function toggleAudio() {
  isAudioPlaying = !isAudioPlaying;
  const audioText = document.getElementById('audio-widget-text');
  if (audioText) {
    audioText.textContent = isAudioPlaying ? '🎶 Playing Bakery Acoustic...' : '🎵 Play Music';
  }
  showToast(isAudioPlaying ? '🎶 Playing bakery acoustic music...' : '🔇 Audio paused');
}

// Cart Drawer & Checkout
function initCartDrawer() {
  const cartBtn = document.getElementById('cart-btn');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const clearCartBtn = document.getElementById('clear-cart-btn');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);

  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      cart = [];
      saveCartToLocal();
      renderCart();
      showToast('Cart cleared! 🧹');
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', proceedToCheckout);
  }
}

export function openCart() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (drawer) drawer.classList.add('open');
  if (backdrop) backdrop.classList.add('open');
}

export function closeCart() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (drawer) drawer.classList.remove('open');
  if (backdrop) backdrop.classList.remove('open');
}

export function addToCart(id, name, price, img) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, img, qty: 1 });
  }

  saveCartToLocal();
  renderCart();
  showToast(`Added <strong>${name}</strong> (₱${price}) to cart! 🥖`);
  openCart();
}

export function updateQuantity(id, change) {
  const item = cart.find(i => i.id === id);
  if (!item) return;

  item.qty += change;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== id);
  }

  saveCartToLocal();
  renderCart();
}

export function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCartToLocal();
  renderCart();
  showToast('Item removed from cart');
}

function renderCart() {
  const container = document.getElementById('cart-items-container');
  const badge = document.getElementById('cart-badge');
  const subtotalEl = document.getElementById('cart-subtotal');
  const totalEl = document.getElementById('cart-total');

  if (!container) return;

  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

  if (badge) badge.textContent = totalCount;
  if (subtotalEl) subtotalEl.textContent = `₱${subtotal.toFixed(2)}`;
  if (totalEl) totalEl.textContent = `₱${subtotal.toFixed(2)}`;

  if (cart.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; color: var(--color-text-muted); padding: 40px 10px;">
        <i class="fa-solid fa-basket-shopping" style="font-size: 2.5rem; margin-bottom: 12px;"></i>
        <h4>Your cart is empty</h4>
        <p style="font-size: 0.85rem;">Explore our bakery menu to add delicious items!</p>
      </div>
    `;
    return;
  }

  let html = '';
  cart.forEach(item => {
    const itemTotal = (item.price * item.qty).toFixed(2);
    html += `
      <div class="cart-item">
        <img src="${item.img || 'cookies.jpg'}" alt="${item.name}" class="cart-item-img">
        <div style="flex-grow: 1;">
          <div style="font-weight: 700; font-size: 0.9rem; color: var(--color-white);">${item.name}</div>
          <div style="color: var(--color-green-light); font-weight: 700; font-size: 0.85rem;">₱${itemTotal}</div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button onclick="updateQuantity('${item.id}', -1)" style="background: rgba(255,255,255,0.1); border: none; color: white; width: 24px; height: 24px; border-radius: 4px; cursor: pointer;">-</button>
          <span style="font-weight: 700; font-size: 0.9rem;">${item.qty}</span>
          <button onclick="updateQuantity('${item.id}', 1)" style="background: rgba(255,255,255,0.1); border: none; color: white; width: 24px; height: 24px; border-radius: 4px; cursor: pointer;">+</button>
        </div>
        <button onclick="removeFromCart('${item.id}')" style="background: none; border: none; color: #EF4444; cursor: pointer; padding: 4px;">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `;
  });

  container.innerHTML = html;
}

function proceedToCheckout() {
  if (cart.length === 0) {
    showToast('Your cart is empty! Add items first.');
    return;
  }

  closeCart();

  const orderForm = document.getElementById('checkout-order-modal');
  if (orderForm) {
    orderForm.classList.add('open');
  } else {
    window.location.href = 'menu.html#order-form-section';
  }
}

// Order Creation & Placement
function initOrderForm() {
  const form = document.getElementById('bakery-order-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('order-name').value;
      const email = document.getElementById('order-email').value;
      const phone = document.getElementById('order-phone').value;
      const address = document.getElementById('order-address').value;
      const notes = document.getElementById('order-notes').value;

      let total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
      if (total === 0) total = 40.00;

      const orderId = 'DRM-' + Math.floor(1000 + Math.random() * 9000);
      const createdAt = Date.now();

      const itemsSummary = cart.length > 0 
        ? cart.map(i => `${i.name} (x${i.qty})`).join(', ') 
        : (notes || 'Gourmet Gooey Chocolate Cookie (x1)');

      // Save to Firestore
      if (db) {
        try {
          await addDoc(collection(db, "orders"), {
            customerName: name,
            email: email,
            phone: phone,
            address: address,
            items: itemsSummary,
            total: total,
            status: "Pending",
            createdAt: new Date(createdAt),
            date: new Date().toLocaleDateString()
          });
        } catch (err) {
          console.warn("Firestore order add error:", err);
        }
      }

      // Add to local state
      const newOrder = {
        id: orderId,
        name: name,
        email: email,
        phone: phone,
        type: address,
        date: new Date().toLocaleDateString(),
        items: itemsSummary,
        total: total,
        status: 'Pending',
        createdAt: createdAt,
        timestamp: new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      orders = orders.filter(o => o.id !== orderId);
      orders.unshift(newOrder);
      saveOrdersToLocal();

      cart = [];
      saveCartToLocal();
      renderCart();
      form.reset();

      const modal = document.getElementById('checkout-order-modal');
      if (modal) modal.classList.remove('open');

      showToast(`🎉 Order #${orderId} Placed Successfully! Note: You have 3 mins to cancel.`);
      renderCustomerOrdersTracker();
      openTrackerModal();
    });
  }
}

// CUSTOMER ORDER CANCELLATION LOGIC (3-MINUTE RULE)
export function cancelCustomerOrder(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  const now = Date.now();
  const elapsedMs = now - (order.createdAt || now);

  if (elapsedMs > CANCELLATION_LIMIT_MS) {
    showToast('❌ Cancellation Expired! Orders older than 3 minutes cannot be cancelled.');
    return;
  }

  if (confirm(`Are you sure you want to cancel Order #${orderId}?`)) {
    order.status = 'Cancelled';

    if (db && order.docId) {
      try {
        updateDoc(doc(db, "orders", order.docId), { status: 'Cancelled' });
      } catch (e) {
        console.warn("Firestore cancellation sync error:", e);
      }
    }

    saveOrdersToLocal();
    renderCustomerOrdersTracker();
    renderAdminDashboard();
    showToast(`✅ Order #${orderId} has been cancelled.`);
  }
}

// Render Active Customer Tracker UI
export function renderCustomerOrdersTracker() {
  const container = document.getElementById('customer-orders-tracker-list');
  if (!container) return;

  if (orders.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--color-text-muted);">
        <i class="fa-solid fa-receipt" style="font-size: 2.5rem; margin-bottom: 12px; color: var(--color-green-primary);"></i>
        <p>No customer orders placed yet.</p>
      </div>
    `;
    return;
  }

  const now = Date.now();
  let html = '';

  orders.slice(0, 5).forEach(order => {
    const elapsedMs = now - (order.createdAt || now);
    const remainingMs = CANCELLATION_LIMIT_MS - elapsedMs;
    const canCancel = remainingMs > 0 && order.status !== 'Cancelled' && order.status !== 'Completed';

    let timerHTML = '';
    if (order.status === 'Cancelled') {
      timerHTML = `<span class="timer-badge expired"><i class="fa-solid fa-ban"></i> Cancelled</span>`;
    } else if (order.status === 'Completed') {
      timerHTML = `<span class="timer-badge active" style="color: var(--color-green-light); border-color: var(--color-green-primary);"><i class="fa-solid fa-check-double"></i> Completed</span>`;
    } else if (canCancel) {
      const totalSecondsLeft = Math.floor(remainingMs / 1000);
      const mins = Math.floor(totalSecondsLeft / 60);
      const secs = totalSecondsLeft % 60;
      const formattedTime = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
      timerHTML = `<span class="timer-badge active"><i class="fa-solid fa-stopwatch"></i> Cancel window: ${formattedTime} left</span>`;
    } else {
      timerHTML = `<span class="timer-badge expired"><i class="fa-solid fa-lock"></i> Cancellation Expired (>3 mins)</span>`;
    }

    const statusBadge = order.status === 'Cancelled'
      ? `<span class="status-badge cancelled">Cancelled</span>`
      : (order.status === 'Completed' ? `<span class="status-badge completed">Completed</span>` : `<span class="status-badge pending">Pending</span>`);

    html += `
      <div class="order-tracker-card">
        <div class="order-tracker-header">
          <div>
            <strong style="color: var(--color-white); font-size: 1.05rem;">Order #${order.id}</strong>
            <span style="font-size: 0.8rem; color: var(--color-text-muted); margin-left: 8px;">(${order.timestamp || 'Just now'})</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            ${statusBadge}
            ${timerHTML}
          </div>
        </div>

        <div style="font-size: 0.88rem; color: #D4C7BF; margin-bottom: 12px;">
          <strong>Items:</strong> ${order.items} <br>
          <strong>Total:</strong> <span style="color: var(--color-green-light); font-weight: 700;">₱${(order.total || 0).toFixed(2)}</span>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center;">
          <small style="color: var(--color-text-muted);">${order.type || 'Pickup'}</small>
          ${canCancel ? `
            <button onclick="cancelCustomerOrder('${order.id}')" class="btn-text-danger" style="background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 20px; padding: 6px 14px;">
              <i class="fa-solid fa-xmark"></i> Cancel Order
            </button>
          ` : `
            <button disabled style="opacity: 0.5; cursor: not-allowed; background: rgba(255,255,255,0.05); color: var(--color-text-muted); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 6px 14px; font-size: 0.8rem;">
              <i class="fa-solid fa-lock"></i> Cancel Unavailable
            </button>
          `}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

export function openTrackerModal() {
  const modal = document.getElementById('tracker-modal');
  if (modal) {
    renderCustomerOrdersTracker();
    modal.classList.add('open');
  }
}

export function closeTrackerModal() {
  const modal = document.getElementById('tracker-modal');
  if (modal) modal.classList.remove('open');
}

// Menu Search and Filtering
function initMenuFiltersAndSearch() {
  const filterTabs = document.querySelectorAll('.filter-tab');
  const foodCards = document.querySelectorAll('.food-card');
  const searchInput = document.getElementById('menu-search-input');

  if (filterTabs.length > 0) {
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const filter = tab.getAttribute('data-filter');
        filterMenuGrid(filter, searchInput ? searchInput.value : '');
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const activeTab = document.querySelector('.filter-tab.active');
      const filter = activeTab ? activeTab.getAttribute('data-filter') : 'all';
      filterMenuGrid(filter, e.target.value);
    });
  }
}

function filterMenuGrid(category, query) {
  const foodCards = document.querySelectorAll('.food-card');
  const q = query.toLowerCase().trim();

  foodCards.forEach(card => {
    const cardCat = card.getAttribute('data-category');
    const title = card.querySelector('.food-card-title')?.textContent.toLowerCase() || '';
    
    const matchesCategory = (category === 'all' || cardCat === category);
    const matchesQuery = (q === '' || title.includes(q));

    if (matchesCategory && matchesQuery) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
}

// Admin Page Initialization & Controls
function initAdminPage() {
  const loginForm = document.getElementById('admin-page-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const pass = document.getElementById('admin-pass-input').value;
      if (pass === 'admin123') {
        sessionStorage.setItem('doughremi_admin_auth', 'true');
        showAdminContent();
        showToast('🔓 Admin login successful!');
      } else {
        showToast('❌ Incorrect Passcode. (Try: admin123)');
      }
    });

    if (sessionStorage.getItem('doughremi_admin_auth') === 'true') {
      showAdminContent();
    }
  }
}

function showAdminContent() {
  const loginCard = document.getElementById('admin-login-card');
  const adminDashboard = document.getElementById('admin-dashboard-section');
  if (loginCard) loginCard.style.display = 'none';
  if (adminDashboard) adminDashboard.style.display = 'block';
  renderAdminDashboard();
}

export function renderAdminDashboard() {
  const tbody = document.getElementById('admin-orders-table-body');
  const totalOrdersEl = document.getElementById('admin-total-orders');
  const totalRevenueEl = document.getElementById('admin-total-revenue');
  const pendingOrdersEl = document.getElementById('admin-pending-orders');

  if (!tbody) return;

  const totalCount = orders.length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? (o.total || 0) : 0), 0);
  const pendingCount = orders.filter(o => o.status === 'Pending').length;

  if (totalOrdersEl) totalOrdersEl.textContent = totalCount;
  if (totalRevenueEl) totalRevenueEl.textContent = `₱${totalRevenue.toFixed(2)}`;
  if (pendingOrdersEl) pendingOrdersEl.textContent = pendingCount;

  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; color: var(--color-text-muted); padding: 40px;">
          No customer orders received yet.
        </td>
      </tr>
    `;
    return;
  }

  const now = Date.now();
  let html = '';

  orders.forEach(order => {
    const elapsedMs = now - (order.createdAt || now);
    const elapsedMins = Math.floor(elapsedMs / (1000 * 60));
    const elapsedSecs = Math.floor((elapsedMs % (1000 * 60)) / 1000);

    const statusBadge = order.status === 'Cancelled'
      ? `<span class="status-badge cancelled">Cancelled</span>`
      : (order.status === 'Completed' ? `<span class="status-badge completed">Completed</span>` : `<span class="status-badge pending">Pending</span>`);

    html += `
      <tr>
        <td><strong>#${order.id}</strong></td>
        <td>
          <strong>${order.name}</strong><br>
          <small style="color: var(--color-text-muted);">${order.email}</small>
        </td>
        <td>
          ${order.phone}<br>
          <small style="color: var(--color-green-light);">${order.type}</small>
        </td>
        <td style="max-width: 250px;">
          <div style="font-size: 0.85rem;">${order.items}</div>
          <div style="font-weight: 700; color: var(--color-green-light); margin-top: 4px;">Total: ₱${(order.total || 0).toFixed(2)}</div>
        </td>
        <td>
          <small>${order.timestamp || 'Today'}</small><br>
          <small style="font-family: var(--font-mono); color: var(--color-text-muted);">${elapsedMins}m ${elapsedSecs}s ago</small>
        </td>
        <td>${statusBadge}</td>
        <td>
          <button onclick="toggleOrderStatus('${order.id}', '${order.docId || ''}')" class="btn btn-primary" style="padding: 6px 12px; font-size: 0.75rem; margin-bottom: 4px;">
            ${order.status === 'Completed' ? 'Mark Pending ⏳' : 'Mark Done ✓'}
          </button>
          <button onclick="deleteOrder('${order.id}', '${order.docId || ''}')" class="btn-text-danger" style="display: block; font-size: 0.78rem;">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

export async function toggleOrderStatus(id, docId) {
  const order = orders.find(o => o.id === id);
  if (!order) return;

  order.status = (order.status === 'Completed') ? 'Pending' : 'Completed';

  if (db && docId) {
    try {
      await updateDoc(doc(db, "orders", docId), { status: order.status });
    } catch (e) {
      console.warn("Firestore update error:", e);
    }
  }

  saveOrdersToLocal();
  renderAdminDashboard();
  renderCustomerOrdersTracker();
  showToast(`Order #${id} status changed to ${order.status}!`);
}

export async function deleteOrder(id, docId) {
  orders = orders.filter(o => o.id !== id);

  if (db && docId) {
    try {
      await deleteDoc(doc(db, "orders", docId));
    } catch (e) {
      console.warn("Firestore delete error:", e);
    }
  }

  saveOrdersToLocal();
  renderAdminDashboard();
  renderCustomerOrdersTracker();
  showToast(`Order #${id} deleted.`);
}

export function clearAllOrders() {
  if (confirm('Are you sure you want to clear all orders?')) {
    orders = [];
    saveOrdersToLocal();
    renderAdminDashboard();
    renderCustomerOrdersTracker();
    showToast('All orders cleared.');
  }
}

// Toast Helper
export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i class="fa-solid fa-bread-slice" style="color: var(--color-green-light); font-size: 1.1rem;"></i>
    <div>${message}</div>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Global Exports
window.addToCart = addToCart;
window.openCart = openCart;
window.closeCart = closeCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.renderWhiteShowcase = renderWhiteShowcase;
window.setWhiteShowcaseItem = setWhiteShowcaseItem;
window.nextWhiteShowcaseItem = nextWhiteShowcaseItem;
window.prevWhiteShowcaseItem = prevWhiteShowcaseItem;
window.setHeroBackground = setHeroBackground;
window.toggleAudio = toggleAudio;
window.cancelCustomerOrder = cancelCustomerOrder;
window.openTrackerModal = openTrackerModal;
window.closeTrackerModal = closeTrackerModal;
window.toggleOrderStatus = toggleOrderStatus;
window.deleteOrder = deleteOrder;
window.clearAllOrders = clearAllOrders;
