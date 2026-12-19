(function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const configured = !!cfg.apiKey && !String(cfg.apiKey).includes('COLOQUE_AQUI') && !!cfg.projectId && !String(cfg.projectId).includes('COLOQUE_AQUI');

  let app = null, db = null, auth = null;
  if (configured && window.firebase) {
    app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
    db = firebase.firestore();
    auth = firebase.auth();
  }

  function isReady() { return !!db; }

  // ---------- local fallbacks ----------
  const LS = {
    services: 'site_demo_services_v1',
    orders: 'site_demo_orders_v1',
    settings: 'site_demo_settings_v1',
    content: 'site_demo_content_v1',
    auth: 'site_demo_admin_auth_v1',
    cart: 'site_demo_cart_v1'
  };
  function loadJSON(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
  function saveJSON(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function uid() { return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

  // ---------- content ----------
  async function getContent() {
    if (!db) return (typeof window.loadSiteContent === 'function') ? window.loadSiteContent() : (window.DEFAULT_SITE_CONTENT || {});
    const snap = await db.collection('site').doc('content').get();
    const remote = snap.exists ? (snap.data().content || {}) : {};
    return (typeof window.mergeSiteContent === 'function') ? window.mergeSiteContent(remote) : remote;
  }
  async function saveContent(content) {
    if (!db) { if (typeof window.saveSiteContent === 'function') window.saveSiteContent(content); else saveJSON(LS.content, content); return; }
    await db.collection('site').doc('content').set({ content, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  }
  async function resetContent() {
    const def = (typeof window.mergeSiteContent === 'function') ? window.mergeSiteContent({}) : (window.DEFAULT_SITE_CONTENT || {});
    await saveContent(def);
    return def;
  }

  // ---------- services ----------
  async function getServices() {
    if (!db) {
      const data = loadJSON(LS.services, null);
      return Array.isArray(data) ? data : [];
    }
    const snap = await db.collection('services').orderBy('sortOrder', 'asc').get().catch(async () => {
      // fallback if no index/order field issues
      return await db.collection('services').get();
    });
    return snap.docs.map((d, i) => {
      const s = d.data() || {};
      return { id: d.id, name: s.name || '', description: s.description || '', price: s.price || '', tag: s.tag || '', icon: s.icon || '', sortOrder: s.sortOrder ?? i };
    }).sort((a,b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }
  async function saveServices(services) {
    if (!db) { saveJSON(LS.services, services); return services; }
    const list = (Array.isArray(services) ? services : []).map((s, i) => ({
      id: s.id || uid(),
      name: s.name || '',
      description: s.description || '',
      price: s.price || '',
      tag: s.tag || '',
      icon: s.icon || '',
      sortOrder: i
    }));
    const existing = await db.collection('services').get();
    const keep = new Set(list.map(s => s.id));
    const batch = db.batch();
    existing.docs.forEach(doc => { if (!keep.has(doc.id)) batch.delete(doc.ref); });
    list.forEach(s => {
      const ref = db.collection('services').doc(s.id);
      batch.set(ref, { name: s.name, description: s.description, price: s.price, tag: s.tag, icon: s.icon, sortOrder: s.sortOrder }, { merge: true });
    });
    await batch.commit();
    return list;
  }

  // ---------- orders ----------
  async function getOrders() {
    if (!db) {
      const data = loadJSON(LS.orders, []);
      return Array.isArray(data) ? data : [];
    }
    const snap = await db.collection('orders').orderBy('createdAt', 'desc').get().catch(async () => await db.collection('orders').get());
    return snap.docs.map(d => {
      const r = d.data() || {};
      const data = r.data || {};
      return {
        ...data,
        id: d.id,
        status: r.status || data.status || 'pendente',
        createdAt: r.createdAt || data.createdAt || null,
        updatedAt: r.updatedAt || data.updatedAt || null
      };
    });
  }
  async function createOrder(payload) {
    const order = {
      id: makeOrderId(),
      ...payload,
      status: 'pendente',
      createdAt: new Date().toISOString()
    };
    if (!db) {
      const orders = loadJSON(LS.orders, []);
      orders.unshift(order);
      saveJSON(LS.orders, orders);
      return order;
    }
    const { id, status, createdAt, updatedAt, ...rest } = order;
    await db.collection('orders').doc(id).set({
      data: rest,
      status,
      createdAt,
      updatedAt: createdAt
    });
    return order;
  }
  async function updateOrder(id, patch) {
    if (!db) {
      const orders = loadJSON(LS.orders, []);
      const idx = orders.findIndex(o => o.id === id);
      if (idx === -1) return null;
      orders[idx] = { ...orders[idx], ...patch, updatedAt: new Date().toISOString() };
      saveJSON(LS.orders, orders);
      return orders[idx];
    }
    const ref = db.collection('orders').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const cur = snap.data() || {};
    const merged = { ...(cur.data || {}), ...patch };
    const status = patch.status || cur.status || 'pendente';
    const updatedAt = new Date().toISOString();
    delete merged.id; delete merged.status; delete merged.createdAt; delete merged.updatedAt;
    await ref.set({ data: merged, status, updatedAt }, { merge: true });
    return { ...merged, id, status, createdAt: cur.createdAt, updatedAt };
  }
  async function deleteOrder(id) {
    if (!db) {
      const orders = loadJSON(LS.orders, []).filter(o => o.id !== id);
      saveJSON(LS.orders, orders);
      return;
    }
    await db.collection('orders').doc(id).delete();
  }

  function makeOrderId() {
    const y = new Date().getFullYear();
    const seq = String(Math.floor(Math.random() * 9000) + 1000);
    return `PED-${y}-${seq}`;
  }

  // ---------- settings ----------
  async function getSettings() {
    if (!db) {
      try { const raw = localStorage.getItem(LS.settings); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    }
    const snap = await db.collection('site').doc('settings').get();
    return snap.exists ? (snap.data().settings || null) : null;
  }
  async function saveSettings(settings) {
    if (!db) { saveJSON(LS.settings, settings); return; }
    await db.collection('site').doc('settings').set({ settings, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  }

  // ---------- auth ----------
  async function getSession() {
    if (!auth) return localStorage.getItem(LS.auth) === '1' ? { local: true } : null;
    return new Promise((resolve) => {
      const unsub = auth.onAuthStateChanged((user) => { unsub(); resolve(user); });
    });
  }
  async function signIn(email, password) {
    if (!auth) {
      const ok = (email === 'admin' && password === '031211');
      if (ok) localStorage.setItem(LS.auth, '1');
      return { ok, error: ok ? null : 'Usuário ou senha incorretos.' };
    }
    try {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      return { ok: true, session: cred.user, error: null };
    } catch (err) {
      return { ok: false, error: err?.message || 'Falha no login.' };
    }
  }
  async function signOut() {
    if (!auth) { localStorage.removeItem(LS.auth); return; }
    await auth.signOut();
  }
  function onAuthChange(cb) {
    if (!auth) return () => {};
    return auth.onAuthStateChanged((user) => cb(user));
  }

  // ---------- carrinho ----------
  async function getCart() {
    if (!db) { const data = loadJSON(LS.cart, []); return Array.isArray(data) ? data : []; }
    const snap = await db.collection('cart').get().catch(() => []);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  async function saveCart(cart) {
    if (!db) { saveJSON(LS.cart, cart); return; }
    const list = cart.map(c => ({ id: c.id || uid(), productId: c.productId, quantity: c.quantity, addedAt: c.addedAt }));
    const snap = await db.collection('cart').get();
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    list.forEach(item => batch.set(db.collection('cart').doc(item.id), item));
    await batch.commit();
    return list;
  }
  async function clearCart() {
    if (!db) { saveJSON(LS.cart, []); return; }
    const snap = await db.collection('cart').get();
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  }
  async function addToCart(productId, quantity = 1) {
    const cart = await getCart();
    const existing = cart.find(c => c.productId === productId);
    if (existing) { existing.quantity += quantity; } else {
      cart.push({ id: uid(), productId, quantity, addedAt: new Date().toISOString() });
    }
    if (!db) { saveJSON(LS.cart, cart); return cart; }
    return saveCart(cart);
  }
  async function removeFromCart(productId) {
    const cart = await getCart();
    const filtered = cart.filter(c => c.productId !== productId);
    if (!db) { saveJSON(LS.cart, filtered); return filtered; }
    return saveCart(filtered);
  }

  window.Store = {
    configured,
    isReady,
    getContent, saveContent, resetContent,
    getServices, saveServices,
    getOrders, createOrder, updateOrder, deleteOrder,
    getCart, addToCart, removeFromCart, clearCart,
    getSettings, saveSettings,
    getSession, signIn, signOut, onAuthChange
  };
})();
