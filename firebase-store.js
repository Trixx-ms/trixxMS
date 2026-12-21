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
    buyerProfiles: 'site_demo_buyer_profiles_v1'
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
  function normalizeService(s, i = 0) {
    return {
      id: s?.id || uid(),
      name: s?.name || '',
      description: s?.description || '',
      price: s?.price || '',
      tag: s?.tag || s?.category || '',
      category: s?.category || s?.tag || '',
      icon: s?.icon || '',
      image: s?.image || '',
      imageHeight: Number(s?.imageHeight || 0) || 0,
      imageFit: s?.imageFit || 'cover',
      sortOrder: s?.sortOrder ?? i
    };
  }

  async function getServices() {
    if (!db) {
      const data = loadJSON(LS.services, null);
      return Array.isArray(data) ? data.map((s, i) => normalizeService(s, i)) : [];
    }
    const snap = await db.collection('services').orderBy('sortOrder', 'asc').get().catch(async () => {
      // fallback if no index/order field issues
      return await db.collection('services').get();
    });
    return snap.docs.map((d, i) => normalizeService({ id: d.id, ...(d.data() || {}) }, i))
      .sort((a,b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }
  async function saveServices(services) {
    if (!db) { const list = (Array.isArray(services)?services:[]).map((s,i)=>normalizeService(s,i)); saveJSON(LS.services, list); return list; }
    const list = (Array.isArray(services) ? services : []).map((s, i) => normalizeService(s, i));
    const existing = await db.collection('services').get();
    const keep = new Set(list.map(s => s.id));
    const batch = db.batch();
    existing.docs.forEach(doc => { if (!keep.has(doc.id)) batch.delete(doc.ref); });
    list.forEach(s => {
      const ref = db.collection('services').doc(s.id);
      const { id, ...data } = s;
      batch.set(ref, data, { merge: true });
    });
    await batch.commit();
    return list;
  }
  async function saveService(service) {
    const s = normalizeService(service, 9999);
    if (!db) {
      const list = await getServices();
      const idx = list.findIndex(x => x.id === s.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...s }; else list.push(s);
      saveJSON(LS.services, list.map((x,i)=>normalizeService(x,i)));
      return s;
    }
    const ref = db.collection('services').doc(s.id);
    const snap = await ref.get();
    const payload = { ...s };
    if (!snap.exists && (payload.sortOrder == null || payload.sortOrder === 9999)) {
      const existing = await db.collection('services').get();
      payload.sortOrder = existing.size;
    }
    const { id, ...data } = payload;
    await ref.set(data, { merge: true });
    return { id, ...data };
  }
  async function deleteService(id) {
    if (!db) {
      const list = (await getServices()).filter(s => s.id !== id);
      saveJSON(LS.services, list.map((x,i)=>normalizeService(x,i)));
      return;
    }
    await db.collection('services').doc(id).delete();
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
    const now = new Date().toISOString();
    const order = {
      id: (payload && payload.id) ? String(payload.id) : makeOrderId(),
      ...payload,
      status: (payload && payload.status) ? payload.status : 'pendente',
      createdAt: (payload && payload.createdAt) ? payload.createdAt : now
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
      updatedAt: updatedAt || createdAt
    }, { merge: true });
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
    const merged = { ...(cur.data || {}), ...(patch || {}) };
    const status = (patch && patch.status) || cur.status || 'pendente';
    const updatedAt = new Date().toISOString();
    delete merged.id; delete merged.status; delete merged.createdAt; delete merged.updatedAt;
    await ref.set({ data: merged, status, updatedAt }, { merge: true });
    return { ...merged, id, status, createdAt: cur.createdAt, updatedAt };
  }
  async function saveOrder(order) {
    if (!order) return null;
    const id = order.id || makeOrderId();
    if (!db) {
      const orders = loadJSON(LS.orders, []);
      const idx = orders.findIndex(o => o.id === id);
      const merged = { ...(idx >= 0 ? orders[idx] : {}), ...order, id, updatedAt: new Date().toISOString() };
      if (idx >= 0) orders[idx] = merged; else orders.unshift(merged);
      saveJSON(LS.orders, orders);
      return merged;
    }
    const ref = db.collection('orders').doc(id);
    const snap = await ref.get();
    const cur = snap.exists ? (snap.data() || {}) : {};
    const curData = cur.data || {};
    const { id: _id, status, createdAt, updatedAt, ...rest } = { ...curData, ...order, id };
    const nextStatus = status || order.status || cur.status || 'pendente';
    const nextCreatedAt = createdAt || order.createdAt || cur.createdAt || new Date().toISOString();
    const nextUpdatedAt = new Date().toISOString();
    await ref.set({ data: rest, status: nextStatus, createdAt: nextCreatedAt, updatedAt: nextUpdatedAt }, { merge: true });
    return { ...rest, id, status: nextStatus, createdAt: nextCreatedAt, updatedAt: nextUpdatedAt };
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

  // ---------- buyer profiles (customer accounts: RA + dígito, no password) ----------
  function normalizeBuyerProfile(p) {
    if (!p || typeof p !== "object") return null;
    const ra = String(p.ra || "").replace(/\D/g, "").trim();
    const digito = String(p.digito || "").replace(/\D/g, "").trim();
    const nomeCompleto = String(p.nomeCompleto || "").trim();
    if (!ra || !digito) return null;
    return {
      id: String(p.id || (`buyer_${ra}_${digito}`)),
      nomeCompleto,
      ra,
      digito,
      serie: String(p.serie || p.serieId || "").trim(),
      photo: String(p.photo || p.avatar || "").trim(),
      email: String(p.email || "").trim(),
      whatsapp: String(p.whatsapp || p.telefone || "").trim(),
      documento: String(p.documento || "").trim(),
      cep: String(p.cep || "").trim(),
      endereco: String(p.endereco || "").trim(),
      custom: (p.custom && typeof p.custom === "object" && !Array.isArray(p.custom)) ? p.custom : {},
      updatedAt: p.updatedAt || new Date().toISOString(),
      createdAt: p.createdAt || p.updatedAt || new Date().toISOString()
    };
  }

  async function getBuyerProfiles() {
    if (!db) {
      const list = loadJSON(LS.buyerProfiles, []);
      return Array.isArray(list) ? list.map(normalizeBuyerProfile).filter(Boolean) : [];
    }
    const snap = await db.collection("buyerProfiles").orderBy("updatedAt", "desc").get().catch(async () => await db.collection("buyerProfiles").get());
    return snap.docs.map(d => normalizeBuyerProfile({ id: d.id, ...(d.data() || {}) })).filter(Boolean);
  }

  async function getBuyerProfileByRaDigit(ra, digito) {
    const id = `buyer_${String(ra || "").trim()}_${String(digito || "").trim()}`;
    if (!db) {
      const list = await getBuyerProfiles();
      return list.find(p => p.id === id) || null;
    }
    const doc = await db.collection("buyerProfiles").doc(id).get();
    if (!doc.exists) return null;
    return normalizeBuyerProfile({ id: doc.id, ...(doc.data() || {}) });
  }

  async function saveBuyerProfile(profile) {
    const normalized = normalizeBuyerProfile(profile);
    if (!normalized) return null;
    if (!db) {
      const list = await getBuyerProfiles();
      const idx = list.findIndex(p => p.id === normalized.id);
      const merged = { ...(idx >= 0 ? list[idx] : {}), ...normalized, updatedAt: new Date().toISOString(), createdAt: (idx >= 0 ? list[idx].createdAt : normalized.createdAt) || new Date().toISOString() };
      if (idx >= 0) list[idx] = merged; else list.unshift(merged);
      saveJSON(LS.buyerProfiles, list);
      return merged;
    }
    const ref = db.collection("buyerProfiles").doc(normalized.id);
    const snap = await ref.get();
    const cur = snap.exists ? (snap.data() || {}) : {};
    const payload = { ...cur, ...normalized, createdAt: cur.createdAt || normalized.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
    await ref.set(payload, { merge: true });
    return normalizeBuyerProfile({ id: ref.id, ...payload });
  }

  async function deleteBuyerProfile(id) {
    if (!id) return;
    if (!db) {
      const list = (await getBuyerProfiles()).filter(p => p.id !== id);
      saveJSON(LS.buyerProfiles, list);
      return;
    }
    await db.collection("buyerProfiles").doc(String(id)).delete();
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

  window.Store = {
    configured,
    isReady,
    getContent, saveContent, resetContent,
    getServices, saveServices, saveService, deleteService,
    getOrders, createOrder, updateOrder, saveOrder, deleteOrder,
    getBuyerProfiles, getBuyerProfileByRaDigit, saveBuyerProfile, deleteBuyerProfile,
    getSettings, saveSettings,
    getSession, signIn, signOut, onAuthChange
  };
})();
