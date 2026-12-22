// ========== Admin Panel (compact rebuild) ==========
const ORDERS_KEY = 'site_demo_orders_v1';

function loadJSON(key, fallback) { try { const raw = localStorage.getItem(key); if (!raw) return fallback; return JSON.parse(raw); } catch (e) { return fallback; } }
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function uid() { return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
async function fileToDataUrl(file, opts = {}) {
  const maxDim = Number(opts.maxDim || 1200);
  const maxBytes = Number(opts.maxBytes || 1500000);
  const mime = opts.mime || "image/jpeg";
  const quality = Number(opts.quality || 0.86);
  const readAsDataURL = (f) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(r.error || new Error("Falha ao ler arquivo"));
    r.readAsDataURL(f);
  });
  const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagem inválida"));
    img.src = src;
  });
  const src = await readAsDataURL(file);
  if (!/^image\//i.test(file.type || "")) return src;
  try {
    const img = await loadImage(src);
    let { width, height } = img;
    const scale = Math.min(1, maxDim / Math.max(width || 1, height || 1));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);
    let out = canvas.toDataURL(mime, quality);
    let q = quality;
    while (out.length * 0.75 > maxBytes && q > 0.5) { q -= 0.08; out = canvas.toDataURL(mime, q); }
    return out;
  } catch { return src; }
}
function escapeHtml(str) { return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function fmtDate(iso) { try { const d = new Date(iso); if (isNaN(d.getTime())) return '-'; return d.toLocaleString('pt-BR'); } catch { return '-'; } }
function normalizeStatus(s) { return String(s || 'pendente').toLowerCase().trim().replace(/\s+/g, '_'); }
function statusLabel(s) { const map = { pendente: 'Pendente', em_andamento: 'Em andamento', concluido: 'Concluido', cancelado: 'Cancelado' }; return map[normalizeStatus(s)] || s || 'Pendente'; }
function statusClass(s) { const n = normalizeStatus(s); if (n === 'concluido') return 'is-ok'; if (n === 'em_andamento') return 'is-info'; if (n === 'cancelado') return 'is-danger'; return 'is-warn'; }
function showToast(message, type) { let root = document.getElementById('toastRoot'); if (!root) { root = document.createElement('div'); root.id = 'toastRoot'; root.className = 'toast-root'; document.body.appendChild(root); } const el = document.createElement('div'); el.className = `toast toast-${type || 'info'}`; el.textContent = message; root.appendChild(el); requestAnimationFrame(() => el.classList.add('show')); setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); }, 2600); }

// ---- Data ----
function getContent() { const c = (typeof window.loadSiteContent === 'function') ? window.loadSiteContent() : (window.DEFAULT_SITE_CONTENT || {}); return normalizeContent(c); }
async function loadContent() { if (window.Store) { try { return normalizeContent(await window.Store.getContent()); } catch (e) { console.warn('Store.getContent falhou, usando localStorage', e); } } return getContent(); }
async function saveContent(content) {
  const n = normalizeContent(content);
  if (window.Store && window.Store.isReady()) {
    try { await window.Store.saveContent(n); return n; } catch (e) { console.warn('Store.saveContent falhou, usando localStorage', e); }
  }
  if (typeof window.saveSiteContent === 'function') window.saveSiteContent(n);
  else localStorage.setItem('site_demo_content_v1', JSON.stringify(n));
  // also mirror to local key used by site-content.js
  try { localStorage.setItem('site_demo_content_v1', JSON.stringify(n)); } catch {}
  return n;
}
function normalizeContent(c) {
  c = c || {}; c.meta = c.meta || {}; c.brand = c.brand || {}; c.hero = c.hero || {}; c.hero.card = c.hero.card || {};
  c.hero.card.style = { ...(window.CARD_STYLE_DEFAULTS || {}), ...(c.hero.card.style || {}) };
  c.hero.stats = Array.isArray(c.hero.stats) ? c.hero.stats : [];
  c.hero.cardChecklist = Array.isArray(c.hero.cardChecklist) ? c.hero.cardChecklist : [];
  c.hero.cardAvatars = Array.isArray(c.hero.cardAvatars) ? c.hero.cardAvatars : [];
  c.features = Array.isArray(c.features) ? c.features : [];
  c.contact = c.contact || {}; c.contact.channels = Array.isArray(c.contact.channels) ? c.contact.channels : [];
  c.socialLinks = Array.isArray(c.socialLinks) ? c.socialLinks : [];
  c.footer = c.footer || {}; c.footer.links = Array.isArray(c.footer.links) ? c.footer.links : [];
  c.requestSection = c.requestSection || {}; c.requestFields = Array.isArray(c.requestFields) ? c.requestFields : [];
  c.reviews = Array.isArray(c.reviews) ? c.reviews : [];
  c.customTabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  c.storeItems = Array.isArray(c.storeItems) ? c.storeItems : [];
  c.intro = c.intro || {};
  c.theme = c.theme || {}; c.visibility = c.visibility || {};
  c.checkout = c.checkout || {};
  c.checkout.requireName = c.checkout.requireName !== false;
  c.checkout.askContact = c.checkout.askContact === true;
  c.checkout.requireContact = c.checkout.askContact === true && c.checkout.requireContact === true;
  c.checkout.nameLabel = String(c.checkout.nameLabel || 'Nome').trim() || 'Nome';
  c.checkout.contactLabel = String(c.checkout.contactLabel || 'WhatsApp / contato').trim() || 'WhatsApp / contato';
  c.checkout.namePlaceholder = String(c.checkout.namePlaceholder || 'Seu nome').trim() || 'Seu nome';
  c.checkout.contactPlaceholder = String(c.checkout.contactPlaceholder || '(00) 00000-0000').trim() || '(00) 00000-0000';
  c.coupons = Array.isArray(c.coupons) ? c.coupons.map(cp => {
    const code = String(cp?.code || '').trim().toUpperCase();
    if (!code) return null;
    return {
      id: String(cp.id || uid()),
      code,
      type: cp?.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(0, Number(cp?.value || 0) || 0),
      minSubtotal: Math.max(0, Number(cp?.minSubtotal || 0) || 0),
      active: cp?.active !== false
    };
  }).filter(Boolean) : [];
  const fixedDefaults = [
    { id: "inicio", label: "Inicio", enabled: true },
    { id: "perfil", label: "Meu perfil", enabled: true }
  ];
  const src = Array.isArray(c.siteTabs) ? c.siteTabs : [];
  c.siteTabs = fixedDefaults.map(d => {
    const f = src.find(t => t && t.id === d.id) || {};
    return { id: d.id, label: String(f.label || d.label), enabled: f.enabled !== false };
  });
  return c;
}



async function loadOrders() {
  let remote = null;
  if (window.Store && window.Store.isReady()) {
    try { const d = await window.Store.getOrders(); if (Array.isArray(d)) remote = d; } catch (e) { console.warn('Store.getOrders falhou, usando localStorage', e); }
  }
  if (Array.isArray(remote)) {
    // quando Store/Firebase está ativo, remoto é a fonte da verdade
    saveJSON(ORDERS_KEY, remote);
    return remote;
  }
  const local = loadJSON(ORDERS_KEY, []);
  return Array.isArray(local) ? local : [];
}
async function saveOrder(order) {
  if (window.Store && window.Store.isReady()) {
    try {
      const saved = await window.Store.saveOrder(order);
      const list = loadJSON(ORDERS_KEY, []);
      const arr = Array.isArray(list) ? list : [];
      const idx = arr.findIndex(o => o && o.id === (saved?.id || order.id));
      const next = { ...(idx >= 0 ? arr[idx] : {}), ...(saved || order) };
      if (idx >= 0) arr[idx] = { ...arr[idx], ...next }; else arr.unshift(next);
      saveJSON(ORDERS_KEY, arr);
      return saved || next;
    } catch(e) { console.warn('Store.saveOrder falhou, usando localStorage', e); }
  }
  const list = loadJSON(ORDERS_KEY, []);
  const arr = Array.isArray(list) ? list : [];
  const idx = arr.findIndex(o => o && o.id === order.id);
  const next = { ...order };
  if (idx >= 0) arr[idx] = { ...arr[idx], ...next }; else arr.unshift(next);
  saveJSON(ORDERS_KEY, arr);
  return next;
}
async function deleteOrder(id) {
  if (window.Store && window.Store.isReady()) {
    try { await window.Store.deleteOrder(id); }
    catch(e) { console.warn('Store.deleteOrder falhou, removendo cache local mesmo assim', e); }
  }
  // remove sempre do cache local para não "ressuscitar" no merge
  const list = loadJSON(ORDERS_KEY, []);
  const arr = Array.isArray(list) ? list : [];
  saveJSON(ORDERS_KEY, arr.filter(o => o && o.id !== id));
}

// ---- State ----
let _content = null;
let _orders = [];
let _buyerProfiles = [];
let _editingStoreItemId = null;

let _selectedTabIndex = 0;
let _selectedBlockIndex = -1;
let _currentSection = 'sectionOrders';
let _contentSaveTimer = null;
let _tabsSaveTimer = null;
let _contentSaveInFlight = false;
let _tabsSaveInFlight = false;
let _contentQueuedSave = false;
let _tabsQueuedSave = false;
let _suppressAutosave = true;

// ---- DOM ----
const loginCard = document.getElementById('adminLoginCard');
const dashboard = document.getElementById('adminDashboard');
const loginForm = document.getElementById('adminLoginForm');
const loginFeedback = document.getElementById('adminLoginFeedback');
const logoutBtn = document.getElementById('adminLogoutBtn');
const refreshBtn = document.getElementById('adminRefreshBtn');
const saveStatusEl = document.getElementById('adminSaveStatus');

// ---- Auth ----
async function isAdmin() { if (window.Store && window.Store.isReady()) { const session = await window.Store.getSession(); return !!session; } try { return localStorage.getItem('site_demo_admin_auth_v1') === '1'; } catch { return false; } }
async function doLogin(email, password) {
  // Try Firebase auth when available, but keep local demo fallback working.
  if (window.Store && window.Store.isReady()) {
    try { await window.Store.signIn(email, password); return true; }
    catch (e) { console.warn('Store.signIn falhou, tentando fallback local', e); }
  }
  if (email === 'admin@demo.com' && password === 'admin123') { localStorage.setItem('site_demo_admin_auth_v1', '1'); return true; }
  throw new Error('Credenciais invalidas (demo: admin@demo.com / admin123)');
}
async function doLogout() { if (window.Store && window.Store.isReady()) { try { await window.Store.signOut(); } catch (e) { console.warn(e); } } localStorage.removeItem('site_demo_admin_auth_v1'); }
function showDashboard() { if (loginCard) loginCard.style.display = 'none'; if (dashboard) dashboard.style.display = ''; if (logoutBtn) logoutBtn.style.display = ''; renderAll(); }
function showLogin() { if (loginCard) loginCard.style.display = ''; if (dashboard) dashboard.style.display = 'none'; if (logoutBtn) logoutBtn.style.display = 'none'; }

function normalizeBuyerProfileRecord(p) {
  if (!p || typeof p !== "object") return null;
  const ra = String(p.ra || "").replace(/\D/g, "").trim();
  const digito = String(p.digito || "").replace(/\D/g, "").trim();
  if (!ra || !digito) return null;
  return {
    id: String(p.id || ("buyer_" + ra + "_" + digito)),
    nomeCompleto: String(p.nomeCompleto || "").trim(),
    ra, digito,
    serie: String(p.serie || p.serieId || "").trim(),
    photo: String(p.photo || p.avatar || "").trim(),
    email: String(p.email || "").trim(),
    whatsapp: String(p.whatsapp || p.telefone || "").trim(),
    documento: String(p.documento || "").trim(),
    cep: String(p.cep || "").trim(),
    endereco: String(p.endereco || "").trim(),
    custom: (p.custom && typeof p.custom === "object" && !Array.isArray(p.custom)) ? p.custom : {},
    updatedAt: p.updatedAt || p.createdAt || null,
    createdAt: p.createdAt || p.updatedAt || null
  };
}
async function loadBuyerProfiles() {
  let remote = null;
  if (window.Store && typeof window.Store.getBuyerProfiles === "function") {
    try {
      const d = await window.Store.getBuyerProfiles();
      if (Array.isArray(d)) remote = d.map(normalizeBuyerProfileRecord).filter(Boolean);
    } catch (e) { console.warn("Store.getBuyerProfiles falhou, usando localStorage", e); }
  }
  const localRaw = loadJSON("site_demo_buyer_profiles_v1", []);
  const local = (Array.isArray(localRaw) ? localRaw : []).map(normalizeBuyerProfileRecord).filter(Boolean);
  if (Array.isArray(remote)) {
    const map = new Map();
    local.forEach(p => { if (p && p.id) map.set(String(p.id), p); });
    remote.forEach(p => { if (p && p.id) map.set(String(p.id), { ...(map.get(String(p.id)) || {}), ...p }); });
    const merged = Array.from(map.values()).sort((a,b)=> String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||'')));
    localStorage.setItem("site_demo_buyer_profiles_v1", JSON.stringify(merged));
    return merged;
  }
  return local;
}
async function deleteBuyerProfileRecord(id) {
  if (window.Store && typeof window.Store.deleteBuyerProfile === "function") {
    try { await window.Store.deleteBuyerProfile(id); } catch (e) { console.warn("Store.deleteBuyerProfile falhou, removendo local", e); }
  }
  const list = loadJSON("site_demo_buyer_profiles_v1", []);
  const arr = Array.isArray(list) ? list : [];
  saveJSON("site_demo_buyer_profiles_v1", arr.filter(p => p && p.id !== id));
}
function getProfileSeriesOptionsFromContent() {
  const p = (_content && _content.profilePage) ? _content.profilePage : {};
  const list = Array.isArray(p.seriesOptions) ? p.seriesOptions : [];
  return list.map((item, idx) => {
    const label = String(item?.label || item?.name || item || "").trim();
    if (!label) return null;
    return { id: String(item?.id || ("serie_" + idx + "_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_"))), label };
  }).filter(Boolean);
}
function getSeriesLabelFromContent(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  const found = getProfileSeriesOptionsFromContent().find(s => s.id === v || s.label === v);
  return found ? found.label : v;
}

function getFilteredBuyerProfiles() {
  const q = String(document.getElementById("profileSearch")?.value || "").trim().toLowerCase();
  return (_buyerProfiles || []).filter(p => {
    if (!q) return true;
    const hay = [p.nomeCompleto,p.ra,p.digito,p.serie,getSeriesLabelFromContent(p.serie),p.email,p.whatsapp,p.documento,p.cep,p.endereco, ...Object.entries(p.custom||{}).map(([k,v]) => `${k} ${String(v ?? "")}`)].join(" ").toLowerCase();
    return hay.includes(q);
  });
}
function renderBuyerProfiles() {
  const tbody = document.getElementById("profilesTableBody");
  if (!tbody) return;
  const list = getFilteredBuyerProfiles().sort((a,b)=> String(b.updatedAt||"").localeCompare(String(a.updatedAt||"")));
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="admin-empty">Nenhum perfil cadastrado ainda.</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(p => {
    const contato = [p.email, p.whatsapp].filter(Boolean).join(" • ") || "-";
    const customEntries = Object.entries(p.custom || {}).filter(([,v]) => String(v ?? "").trim() !== "");
    const customHtml = customEntries.length
      ? `<div style="margin-top:6px;font-size:12px;line-height:1.45;color:#d8d2ef;">${customEntries.map(([k,v]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(v))}</div>`).join("")}</div>`
      : '<div style="margin-top:6px;font-size:12px;color:#b8b1cf;">Sem campos extras</div>';
    const details = `
      <div><strong>Nome:</strong> ${escapeHtml(p.nomeCompleto || "-")}</div>
      <div><strong>RA/Dígito:</strong> ${escapeHtml(p.ra)}-${escapeHtml(p.digito)}</div>
      <div><strong>Série:</strong> ${escapeHtml(getSeriesLabelFromContent(p.serie) || "-")}</div>
      <div><strong>E-mail:</strong> ${escapeHtml(p.email || "-")}</div>
      <div><strong>WhatsApp:</strong> ${escapeHtml(p.whatsapp || "-")}</div>
      <div><strong>Documento:</strong> ${escapeHtml(p.documento || "-")}</div>
      <div><strong>CEP:</strong> ${escapeHtml(p.cep || "-")}</div>
      <div><strong>Endereço:</strong> ${escapeHtml(p.endereco || "-")}</div>
      ${customHtml}
    `;
    const avatar = p.photo
      ? `<img src="${escapeHtml(p.photo)}" alt="Foto de ${escapeHtml(p.nomeCompleto || 'perfil')}">`
      : `<span>${escapeHtml(((p.nomeCompleto||'C').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('') || 'C').toUpperCase())}</span>`;
    return `
      <tr>
        <td>${escapeHtml(fmtDate(p.updatedAt || p.createdAt))}</td>
        <td>
          <div class="admin-profile-cell">
            <div class="admin-profile-avatar">${avatar}</div>
            <div>
              <div class="admin-strong">${escapeHtml(p.nomeCompleto || "(Sem nome)")}</div>
              <div class="admin-muted" style="font-size:12px;margin-top:2px;">${escapeHtml(getSeriesLabelFromContent(p.serie) || "Sem série")}</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(p.ra)}-${escapeHtml(p.digito)}</td>
        <td>${escapeHtml(contato)}</td>
        <td>
          <details><summary style="cursor:pointer;color:#d7c7ff;">Ver dados</summary><div style="margin-top:8px;font-size:12px;line-height:1.5;color:#e9e3fb;min-width:260px;">${details}</div></details>
        </td>
        <td>
          <div class="admin-actions" style="flex-wrap:wrap;">
            <label class="admin-profile-upload" title="Trocar foto">
              <span>Foto</span>
              <input type="file" accept="image/*" data-profile-photo-upload="${escapeHtml(p.id)}">
            </label>
            <button type="button" class="btn-icon" data-copy-profile="${escapeHtml(p.id)}" title="Copiar dados">Copiar</button>
            <button type="button" class="btn-icon danger" data-del-profile="${escapeHtml(p.id)}" title="Excluir">Excluir</button>
          </div>
        </td>
      </tr>`;
  }).join("");

  tbody.querySelectorAll("[data-copy-profile]").forEach(btn => btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-copy-profile");
    const p = (_buyerProfiles || []).find(x => x.id === id);
    if (!p) return;
    const custom = Object.entries(p.custom || {}).map(([k,v]) => `${k}: ${String(v ?? "")}`).join(" | ");
    const text = [
      `Nome: ${p.nomeCompleto || ""}`,
      `RA/Dígito: ${p.ra}-${p.digito}`,
      `Série: ${getSeriesLabelFromContent(p.serie) || ""}`,
      `Campos extras: ${custom || "-"}`
    ].join("\n");
    try { await navigator.clipboard.writeText(text); showToast("Dados do perfil copiados.", "success"); }
    catch { console.log(text); showToast("Não foi possível copiar automaticamente.", "error"); }
  }));

  tbody.querySelectorAll("[data-del-profile]").forEach(btn => btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-del-profile");
    if (!id || !confirm("Excluir este perfil cadastrado?")) return;
    try {
      await deleteBuyerProfileRecord(id);
      _buyerProfiles = (_buyerProfiles || []).filter(p => p.id !== id);
      renderBuyerProfiles();
      showToast("Perfil excluído.", "success");
    } catch (e) { console.error(e); showToast("Erro ao excluir perfil.", "error"); }
  }));

  tbody.querySelectorAll("[data-profile-photo-upload]").forEach(inp => inp.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    const id = inp.getAttribute("data-profile-photo-upload");
    if (!file || !id) return;
    if (!file.type.startsWith("image/")) { showToast("Selecione uma imagem.", "error"); e.target.value = ""; return; }
    try {
      const dataUrl = await fileToDataUrl(file, { maxDim: 512, maxBytes: 350000, mime: "image/jpeg", quality: 0.86 });
      const list = loadJSON("site_demo_buyer_profiles_v1", []);
      const arr = Array.isArray(list) ? list : [];
      const idx = arr.findIndex(p => p && p.id === id);
      const current = (_buyerProfiles || []).find(p => p.id === id) || (idx >= 0 ? arr[idx] : null);
      if (!current) throw new Error("Perfil não encontrado");
      const updated = { ...current, photo: dataUrl, updatedAt: new Date().toISOString() };
      if (window.Store && typeof window.Store.saveBuyerProfile === "function") {
        try { await window.Store.saveBuyerProfile(updated); } catch (err) { console.warn("Falha ao salvar foto no Store, salvando local", err); }
      }
      if (idx >= 0) arr[idx] = { ...arr[idx], ...updated }; else arr.unshift(updated);
      saveJSON("site_demo_buyer_profiles_v1", arr);
      _buyerProfiles = (_buyerProfiles || []).map(p => p.id === id ? { ...p, ...updated } : p);
      renderBuyerProfiles();
      showToast("Foto do perfil atualizada.", "success");
    } catch (err) {
      console.error(err);
      showToast("Erro ao atualizar foto do perfil.", "error");
    } finally {
      e.target.value = "";
    }
  }));
}
// ---- Section nav ----
function showAdminSection(sectionId) {
  _currentSection = sectionId;
  document.querySelectorAll('.admin-section').forEach(sec => { sec.style.display = (sec.id === sectionId) ? '' : 'none'; });
  document.querySelectorAll('.admin-tab[data-section]').forEach(btn => { btn.classList.toggle('active', btn.getAttribute('data-section') === sectionId); });
  // refresh section-specific bits
  if (sectionId === 'sectionOrders') renderOrders();
  if (sectionId === 'sectionProfiles') renderBuyerProfiles();
  if (sectionId === 'sectionStore') { fillStoreTabSelect(); renderStoreItemsAdmin(); }
  if (sectionId === 'sectionCoupons') renderCouponsAdmin();
  if (sectionId === 'sectionTabs') renderTabsEditor();
  if (sectionId === "sectionProfile") fillProfilePageForm();
  if (sectionId === 'sectionContent') fillContentForm();
}
window.showAdminSection = showAdminSection;

function bindSectionNav() {
  document.querySelectorAll('.admin-tab[data-section]').forEach(btn => {
    btn.addEventListener('click', () => showAdminSection(btn.getAttribute('data-section')));
  });
}

// ---- Render all ----
async function renderAll() {
  try {
    _content = await loadContent();
    _orders = await loadOrders();
    _buyerProfiles = await loadBuyerProfiles();
    renderKpis();
    renderOrders();
    renderBuyerProfiles();
    fillStoreTabSelect();
    renderStoreItemsAdmin();
        renderCouponsAdmin();
    renderTabsEditor();
    fillContentForm();
    fillProfilePageForm();
    syncBrand();
  } catch (e) {
    console.error(e);
    showToast('Erro ao carregar painel: ' + (e.message || e), 'error');
  }
}
window.renderAll = renderAll; // debug helper

function syncBrand() {
  const name = _content?.brand?.name || 'Minha Empresa';
  const mark = (name.trim().charAt(0) || 'M').toUpperCase();
  const n = document.getElementById('adminBrandName'); if (n) n.textContent = name;
  const m = document.getElementById('adminBrandMark'); if (m) m.textContent = mark;
  const chip = document.getElementById('adminUserChip'); if (chip) chip.textContent = 'admin';
  const note = document.getElementById('adminModeNote');
  if (note) {
    const fbReady = !!(window.Store && window.Store.isReady && window.Store.isReady());
    if (!fbReady) { note.style.display = ''; note.textContent = 'Modo local/demo ativo: dados salvos neste navegador (localStorage).'; }
    else { note.style.display = ''; note.textContent = 'Firebase ativo. Se permissao falhar, o painel usa fallback local.'; }
  }
}

function renderKpis() {
  const total = _orders.length;
  const pending = _orders.filter(o => normalizeStatus(o.status) === 'pendente').length;
  const progress = _orders.filter(o => normalizeStatus(o.status) === 'em_andamento').length;
  const done = _orders.filter(o => normalizeStatus(o.status) === 'concluido').length;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
  set('statTotal', total); set('statPending', pending); set('statProgress', progress); set('statDone', done);
}

// ---- Orders ----
function getFilteredOrders() {
  const status = document.getElementById('orderStatusFilter')?.value || 'all';
  const q = (document.getElementById('orderSearch')?.value || '').trim().toLowerCase();
  return _orders.filter(o => {
    if (status !== 'all' && normalizeStatus(o.status) !== status) return false;
    if (q) {
      const hay = `${o.customerName||''} ${o.customerPhone||''} ${o.customerEmail||''} ${o.serviceName||''} ${o.itemName||''} ${o.notes||''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
function renderOrders() {
  const tbody = document.getElementById('ordersTableBody'); if (!tbody) return;
  const list = getFilteredOrders();
  if (!list.length) { tbody.innerHTML = `<tr><td colspan="6" class="admin-empty">Nenhum pedido encontrado.</td></tr>`; return; }
  tbody.innerHTML = list.map(o => {
    const type = o.type === 'purchase' ? 'Compra' : (o.type === 'catalog_cart' ? 'Carrinho' : 'Servico');
    const who = escapeHtml(o.customerName || '-');
    const contact = escapeHtml([o.customerPhone, o.customerEmail].filter(Boolean).join(' / ') || '-');
    const svc = escapeHtml(o.serviceName || o.itemName || '-');
    const when = escapeHtml(fmtDate(o.createdAt));
    const st = normalizeStatus(o.status || 'pendente');
    const details = o.details || {};
    const items = Array.isArray(details.items) ? details.items : [];
    const itemsHtml = items.length
      ? `<div class="admin-row-note"><strong>Itens:</strong> ${items.map(it => `${escapeHtml(String(it.quantity || 1))}x ${escapeHtml(it.name || 'Item')}`).join(', ')}</div>`
      : '';
    const fmtMoney = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return '-';
      return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };
    const moneyHtml = (details.totalValue != null)
      ? `<div class="admin-row-note">Subtotal: ${escapeHtml(fmtMoney(details.subtotal))} | Desc: ${escapeHtml(fmtMoney(details.discount || 0))} | Total: ${escapeHtml(fmtMoney(details.totalValue))}${details.couponCode ? ` | Cupom: ${escapeHtml(details.couponCode)}` : ''}</div>`
      : '';
    const raInfo = (details.buyerRa || details.ra) ? `RA: ${escapeHtml(String(details.buyerRa || details.ra))}-${escapeHtml(String(details.buyerDigit || details.digito || ''))}` : '';
    const extraInfo = [raInfo, details.contact ? `Contato: ${escapeHtml(String(details.contact))}` : ''].filter(Boolean).join(' | ');
    const extraHtml = extraInfo ? `<div class="admin-row-note">${extraInfo}</div>` : '';
    const note = o.notes ? `<div class="admin-row-note">${escapeHtml(o.notes)}</div>` : '';
    return `<tr>
      <td>${when}</td>
      <td><span class="admin-pill">${type}</span><div class="admin-strong">${svc}</div>${itemsHtml}${moneyHtml}${extraHtml}${note}</td>
      <td>${who}</td>
      <td>${contact}</td>
      <td><span class="status-badge ${statusClass(st)}">${statusLabel(st)}</span></td>
      <td>
        <div class="admin-actions">
          <select class="admin-select admin-select-sm" data-order-status="${escapeHtml(o.id)}">
            <option value="pendente" ${st==='pendente'?'selected':''}>Pendente</option>
            <option value="em_andamento" ${st==='em_andamento'?'selected':''}>Em andamento</option>
            <option value="concluido" ${st==='concluido'?'selected':''}>Concluido</option>
            <option value="cancelado" ${st==='cancelado'?'selected':''}>Cancelado</option>
          </select>
          <button type="button" class="btn-icon danger" data-order-delete="${escapeHtml(o.id)}" title="Excluir">Excluir</button>
        </div>
      </td>
    </tr>`;
  }).join('');
  tbody.querySelectorAll('[data-order-status]').forEach(sel => sel.addEventListener('change', async (e) => {
    const id = sel.getAttribute('data-order-status');
    const order = _orders.find(o => o.id === id); if (!order) return;
    order.status = e.target.value;
    try { await saveOrder(order); showToast('Status atualizado.', 'success'); renderKpis(); renderOrders(); }
    catch (err) { console.error(err); showToast('Erro ao atualizar status.', 'error'); }
  }));
  tbody.querySelectorAll('[data-order-delete]').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-order-delete'); if (!confirm('Excluir este pedido?')) return;
    try { await deleteOrder(id); _orders = _orders.filter(o => o.id !== id); renderKpis(); renderOrders(); showToast('Pedido excluido.', 'success'); }
    catch (err) { console.error(err); showToast('Erro ao excluir.', 'error'); }
  }));
}
function bindOrdersFilters() {
  const sf = document.getElementById('orderStatusFilter'); if (sf) sf.addEventListener('change', renderOrders);
  const q = document.getElementById('orderSearch'); if (q) q.addEventListener('input', renderOrders);
  document.querySelectorAll('[data-order-filter]').forEach(btn => btn.addEventListener('click', () => {
    const v = btn.getAttribute('data-order-filter') || 'all';
    if (sf) sf.value = v;
    document.querySelectorAll('[data-order-filter]').forEach(b => b.classList.toggle('active', b === btn));
    renderOrders();
  }));
}

// ---- Store items admin ----
function fillStoreTabSelect() {
  const sel = document.getElementById('storeItemTab'); if (!sel) return;
  const current = sel.value;
  const tabs = Array.isArray(_content?.customTabs) ? _content.customTabs : [];
  sel.innerHTML = `<option value="">Todas / sem vinculo</option>` + tabs.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name || 'Aba')}</option>`).join('');
  if (current && Array.from(sel.options).some(o => o.value === current)) sel.value = current;
}
function renderStoreItemsAdmin() {
  const list = document.getElementById('storeItemsAdminList'); if (!list) return;
  const items = Array.isArray(_content?.storeItems) ? _content.storeItems : [];
  if (!items.length) { list.innerHTML = '<div class="admin-empty">Nenhum item cadastrado.</div>'; return; }
  const tabName = (id) => { const t = (_content.customTabs || []).find(x => x.id === id); return t ? t.name : 'Todas as abas'; };
  list.innerHTML = items.map(it => `
    <div class="admin-item-card">
      <div class="admin-item-card-top">
        <span class="admin-pill">${escapeHtml(it.category || 'Item')}</span>
        <span class="admin-price">${escapeHtml(it.price || '')}</span>
      </div>
      <div class="admin-item-card-title">${escapeHtml(it.name || 'Item')}</div>
      <p class="admin-item-card-desc">${escapeHtml(it.description || '')}</p>
      <div class="admin-item-meta">Aba: ${escapeHtml(tabName(it.tabId))} · ${it.active === false ? 'Inativo' : 'Ativo'}</div>
      <div class="admin-item-card-actions">
        <button type="button" class="btn-secondary btn-sm" data-edit-store="${escapeHtml(it.id)}">Editar</button>
        <button type="button" class="btn-danger btn-sm" data-delete-store="${escapeHtml(it.id)}">Excluir</button>
      </div>
    </div>`).join('');
  list.querySelectorAll('[data-edit-store]').forEach(btn => btn.addEventListener('click', () => startEditStoreItem(btn.getAttribute('data-edit-store'))));
  list.querySelectorAll('[data-delete-store]').forEach(btn => btn.addEventListener('click', () => handleDeleteStoreItem(btn.getAttribute('data-delete-store'))));
}
function startEditStoreItem(id) {
  const it = (_content.storeItems || []).find(x => x.id === id); if (!it) return;
  _editingStoreItemId = id;
  document.getElementById('storeItemId').value = it.id;
  document.getElementById('storeItemName').value = it.name || '';
  document.getElementById('storeItemPrice').value = it.price || '';
  document.getElementById('storeItemCategory').value = it.category || '';
  document.getElementById('storeItemImage').value = it.image || '';
  document.getElementById('storeItemDescription').value = it.description || '';
  fillStoreTabSelect(); document.getElementById('storeItemTab').value = it.tabId || '';
  document.getElementById('storeItemActive').checked = it.active !== false;
  const h = document.getElementById('storeItemImageHeight'); if (h) h.value = it.imageHeight || '';
  const fit = document.getElementById('storeItemImageFit'); if (fit) fit.value = it.imageFit || 'cover';
  const prev = document.getElementById('storeItemImagePreview');
  if (prev) { if (it.image) { prev.src = it.image; prev.style.display = ''; } else { prev.removeAttribute('src'); prev.style.display = 'none'; } }
  const bg = document.getElementById('storeItemBgImage'); if (bg) bg.value = it.bgImage || '';
  const bgPrev = document.getElementById('storeItemBgImagePreview');
  if (bgPrev) { if (it.bgImage) { bgPrev.src = it.bgImage; bgPrev.style.display = ''; } else { bgPrev.removeAttribute('src'); bgPrev.style.display = 'none'; } }
  document.getElementById('storeItemSubmitBtn').textContent = 'Salvar item';
  document.getElementById('storeItemCancelBtn').style.display = '';
}
function resetStoreItemForm() {
  _editingStoreItemId = null;
  ['storeItemId','storeItemName','storeItemPrice','storeItemCategory','storeItemImage','storeItemDescription','storeItemImageHeight','storeItemBgImage'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const t = document.getElementById('storeItemTab'); if (t) t.value = '';
  const a = document.getElementById('storeItemActive'); if (a) a.checked = true;
  const fit = document.getElementById('storeItemImageFit'); if (fit) fit.value = 'cover';
  const prev = document.getElementById('storeItemImagePreview'); if (prev) { prev.removeAttribute('src'); prev.style.display = 'none'; }
  const file = document.getElementById('storeItemImageFile'); if (file) file.value = '';
  const bgPrev = document.getElementById('storeItemBgImagePreview'); if (bgPrev) { bgPrev.removeAttribute('src'); bgPrev.style.display = 'none'; }
  const bgFile = document.getElementById('storeItemBgImageFile'); if (bgFile) bgFile.value = '';
  const btn = document.getElementById('storeItemSubmitBtn'); if (btn) btn.textContent = 'Adicionar item';
  const cancel = document.getElementById('storeItemCancelBtn'); if (cancel) cancel.style.display = 'none';
}
async function handleStoreItemSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('storeItemName').value.trim(); if (!name) return;
  const imageHeight = Number(document.getElementById('storeItemImageHeight')?.value || 0) || 0;
  const imageFit = document.getElementById('storeItemImageFit')?.value || 'cover';
  const item = {
    id: _editingStoreItemId || uid(),
    name,
    price: document.getElementById('storeItemPrice').value.trim(),
    category: document.getElementById('storeItemCategory').value.trim(),
    image: document.getElementById('storeItemImage').value.trim(),
    imageHeight,
    imageFit,
    bgImage: (document.getElementById('storeItemBgImage')?.value || '').trim(),
    description: document.getElementById('storeItemDescription').value.trim(),
    tabId: document.getElementById('storeItemTab').value || '',
    active: document.getElementById('storeItemActive').checked
  };
  const list = Array.isArray(_content.storeItems) ? _content.storeItems.slice() : [];
  const idx = list.findIndex(x => x.id === item.id); if (idx >= 0) list[idx] = { ...list[idx], ...item }; else list.push(item);
  _content.storeItems = list;
  try { await saveContent(_content); renderStoreItemsAdmin(); resetStoreItemForm(); showToast('Item salvo.', 'success'); }
  catch (err) { console.error(err); showToast('Erro ao salvar item.', 'error'); }
}
async function handleDeleteStoreItem(id) {
  if (!confirm('Excluir este item?')) return;
  _content.storeItems = (_content.storeItems || []).filter(x => x.id !== id);
  try { await saveContent(_content); renderStoreItemsAdmin(); if (_editingStoreItemId === id) resetStoreItemForm(); showToast('Item excluido.', 'success'); }
  catch (err) { console.error(err); showToast('Erro ao excluir item.', 'error'); }
}
// ---- Tabs editor ----
function getSelectedTab() { const tabs = Array.isArray(_content?.customTabs) ? _content.customTabs : []; return tabs[_selectedTabIndex] || null; }
function ensureTabSelection() { const tabs = _content?.customTabs || []; if (!tabs.length) { _selectedTabIndex = 0; _selectedBlockIndex = -1; return; } if (_selectedTabIndex < 0) _selectedTabIndex = 0; if (_selectedTabIndex >= tabs.length) _selectedTabIndex = tabs.length - 1; const t = tabs[_selectedTabIndex]; if (!Array.isArray(t.blocks)) t.blocks = []; if (_selectedBlockIndex >= t.blocks.length) _selectedBlockIndex = t.blocks.length - 1; }

function renderFixedTabsManager() {
  const wrap = document.getElementById("fixedTabsManager");
  if (!wrap) return;
  normalizeFixedTabs();
  const tabs = Array.isArray(_content?.siteTabs) ? _content.siteTabs : [];
  const customTabs = Array.isArray(_content?.customTabs) ? _content.customTabs : [];
  if (!tabs.length) { wrap.innerHTML = '<div class="admin-empty">Nenhuma aba encontrada.</div>'; return; }
  wrap.innerHTML = tabs.map((t, i) => {
    const isCustom = customTabs.some(ct => ct.id === t.id);
    const isInicio = t.id === 'inicio';
    const badge = isInicio ? 'Início (página principal / personalizável)' : (isCustom ? 'Aba personalizada' : (t.id === 'perfil' ? 'Aba fixa' : 'Aba'));
    return `
    <div class="admin-list-item admin-list-item--stack">
      <div class="admin-list-item-top">
        <div class="admin-list-item-main">
          <strong>${escapeHtml(t.label || t.id)}</strong>
          <div class="admin-item-meta">${escapeHtml(badge)} • ${t.enabled !== false ? 'Visível' : 'Oculta'}</div>
        </div>
        <div class="admin-list-item-actions">
          <button type="button" class="btn-secondary btn-sm" data-fixed-tab-move="${i}" data-dir="-1">Subir</button>
          <button type="button" class="btn-secondary btn-sm" data-fixed-tab-move="${i}" data-dir="1">Descer</button>
        </div>
      </div>
      <div class="admin-form-grid" style="margin-top:10px;">
        <label class="field"><span>Nome da aba</span><input type="text" data-fixed-tab-label="${i}" value="${escapeHtml(t.label || '')}"></label>
        <label class="field field-check"><input type="checkbox" data-fixed-tab-enabled="${i}" ${t.enabled !== false ? 'checked' : ''}> <span>Mostrar no site</span></label>
      </div>
    </div>`;
  }).join('');

  wrap.querySelectorAll('[data-fixed-tab-label]').forEach(inp => inp.addEventListener('input', (e) => {
    const idx = Number(inp.getAttribute('data-fixed-tab-label'));
    if (!_content.siteTabs[idx]) return;
    _content.siteTabs[idx].label = e.target.value;
    const id = _content.siteTabs[idx].id;
    const ct = (_content.customTabs || []).find(t => t.id === id);
    if (ct) ct.name = e.target.value;
    const title = inp.closest('.admin-list-item')?.querySelector('strong');
    if (title) title.textContent = e.target.value || _content.siteTabs[idx].id;
    renderTabsPageList();
    scheduleTabsSave();
  }));
  wrap.querySelectorAll('[data-fixed-tab-enabled]').forEach(inp => inp.addEventListener('change', (e) => {
    const idx = Number(inp.getAttribute('data-fixed-tab-enabled'));
    if (!_content.siteTabs[idx]) return;
    _content.siteTabs[idx].enabled = !!e.target.checked;
    const id = _content.siteTabs[idx].id;
    const ct = (_content.customTabs || []).find(t => t.id === id);
    if (ct) ct.enabled = !!e.target.checked;
    renderFixedTabsManager();
  try { fillHeroTargetSelects(_content); } catch (_) {}
    renderTabsPageList();
    scheduleTabsSave(200);
  }));
  wrap.querySelectorAll('[data-fixed-tab-move]').forEach(btn => btn.addEventListener('click', () => {
    const idx = Number(btn.getAttribute('data-fixed-tab-move'));
    const dir = Number(btn.getAttribute('data-dir'));
    const arr = _content.siteTabs || [];
    const j = idx + dir;
    if (idx < 0 || idx >= arr.length || j < 0 || j >= arr.length) return;
    const [item] = arr.splice(idx, 1);
    arr.splice(j, 0, item);
    normalizeFixedTabs();
    renderFixedTabsManager();
  try { fillHeroTargetSelects(_content); } catch (_) {}
    scheduleTabsSave(200);
  }));
}
function renderTabsEditor() {
  ensureTabSelection();
  renderFixedTabsManager();
  try { fillHeroTargetSelects(_content); } catch (_) {}
  renderTabsPageList();
  renderTabCanvas();
  renderTabInspector();
  fillTabMetaFields();
}
function renderTabsPageList() {
  const wrap = document.getElementById('tabsPageList'); if (!wrap) return;
  const tabs = Array.isArray(_content?.customTabs) ? _content.customTabs : [];
  if (!tabs.length) { wrap.innerHTML = '<div class="admin-empty">Nenhuma aba. Clique em "+ Nova aba".</div>'; return; }
  wrap.innerHTML = tabs.map((t, i) => `<button type="button" class="tabs-page-item ${i===_selectedTabIndex?'active':''}" data-tab-index="${i}"><span class="tabs-page-item-name">${escapeHtml(t.name || 'Aba')}</span><span class="tabs-page-item-meta">${(t.blocks||[]).length} blocos • ${t.enabled === false ? 'oculta' : 'visivel'}</span></button>`).join('');
  wrap.querySelectorAll('[data-tab-index]').forEach(btn => btn.addEventListener('click', () => { syncTabMetaFromInputs(); _selectedTabIndex = Number(btn.getAttribute('data-tab-index')); _selectedBlockIndex = -1; renderTabsEditor(); }));
}
function fillTabMetaFields() {
  const t = getSelectedTab();
  const name = document.getElementById('tabNameInput');
  const bg = document.getElementById('tabBgInput');
  const en = document.getElementById('tabEnabledInput');
  if (name) name.value = t ? (t.name || '') : '';
  if (bg) bg.value = t ? (t.backgroundImage || '') : '';
  if (en) en.checked = t ? (t.enabled !== false) : true;
  const disabled = !t;
  [name,bg,en].forEach(el => { if (el) el.disabled = disabled; });
  ['moveTabUpBtn','moveTabDownBtn','deleteTabBtn'].forEach(id => { const b = document.getElementById(id); if (b) b.disabled = disabled; });
}
function renderTabCanvas() {
  const canvas = document.getElementById('tabCanvas'); if (!canvas) return;
  const t = getSelectedTab();
  if (!t) { canvas.innerHTML = '<div class="tabs-canvas-empty">Crie uma aba para comecar.</div>'; return; }
  const blocks = Array.isArray(t.blocks) ? t.blocks : [];
  if (!blocks.length) { canvas.innerHTML = '<div class="tabs-canvas-empty">Nenhum bloco ainda. Adicione pelo painel da direita.</div>'; return; }
  canvas.innerHTML = blocks.map((b, i) => renderCanvasBlock(b, i, i === _selectedBlockIndex)).join('');
  canvas.querySelectorAll('[data-select-block]').forEach(el => el.addEventListener('click', (e) => { if (e.target.closest('[data-block-action]')) return; _selectedBlockIndex = Number(el.getAttribute('data-select-block')); renderTabCanvas(); renderTabInspector(); }));
  canvas.querySelectorAll('[data-block-action="up"]').forEach(btn => btn.addEventListener('click', () => moveBlock(Number(btn.getAttribute('data-index')), -1)));
  canvas.querySelectorAll('[data-block-action="down"]').forEach(btn => btn.addEventListener('click', () => moveBlock(Number(btn.getAttribute('data-index')), 1)));
  canvas.querySelectorAll('[data-block-action="delete"]').forEach(btn => btn.addEventListener('click', () => deleteBlock(Number(btn.getAttribute('data-index')))));
  canvas.querySelectorAll('[data-inline-edit]').forEach(inp => inp.addEventListener('input', (e) => { const idx = Number(inp.getAttribute('data-inline-edit')); const field = inp.getAttribute('data-field'); if (!_content.customTabs[_selectedTabIndex]?.blocks?.[idx]) return; _content.customTabs[_selectedTabIndex].blocks[idx][field] = e.target.innerText; }));
}
function renderCanvasBlock(b, i, selected) {
  const type = b.type || 'text';
  const labelMap = { heading:'Titulo', text:'Texto', image:'Imagem', gallery:'Galeria', video:'Video', button:'Botao', store:'Itens a venda', products:'Loja (removido)' };
  let preview = '';
  if (type === 'heading') preview = `<h3 class="pv-heading" contenteditable="true" data-inline-edit="${i}" data-field="value">${escapeHtml(b.value || 'Titulo')}</h3>`;
  else if (type === 'text') preview = `<p class="pv-text" contenteditable="true" data-inline-edit="${i}" data-field="value">${escapeHtml(b.value || 'Texto...').replace(/\n/g,'<br>')}</p>`;
  else if (type === 'image') preview = b.url ? `<div class="pv-image"><img src="${escapeHtml(b.url)}" alt=""></div>${b.caption?`<div class="pv-caption">${escapeHtml(b.caption)}</div>`:''}` : `<div class="pv-placeholder">Imagem (defina a URL no painel)</div>`;
  else if (type === 'gallery') { const urls = Array.isArray(b.urls)?b.urls:String(b.urls||'').split('\n').map(s=>s.trim()).filter(Boolean); preview = urls.length ? `<div class="pv-gallery">${urls.slice(0,4).map(u=>`<img src="${escapeHtml(u)}" alt="">`).join('')}</div>` : `<div class="pv-placeholder">Galeria (adicione URLs)</div>`; }
  else if (type === 'video') { const emb = resolveEmbedPreview(b.url); preview = emb ? (emb.type==='video' ? `<div class="pv-video"><video src="${escapeHtml(emb.src)}" controls></video></div>` : `<div class="pv-video"><iframe src="${escapeHtml(emb.src)}" title="Video" loading="lazy"></iframe></div>`) : `<div class="pv-placeholder">Video (cole o link no painel)</div>`; }
  else if (type === 'button') preview = `<div class="pv-button-wrap"><span class="pv-button">${escapeHtml(b.label || 'Botao')}</span></div>`;
  else if (type === 'store') preview = `<div class="pv-store"><strong>${escapeHtml(b.title || 'Itens a venda')}</strong><p class="admin-muted">Os itens vinculados a esta aba aparecem aqui no site.</p></div>`;
  else if (type === 'products') preview = `<div class="pv-placeholder">Bloco antigo de loja (removido). Exclua este bloco.</div>`;
  else preview = `<div class="pv-placeholder">Bloco: ${escapeHtml(type)}</div>`;
  return `<div class="canvas-block ${selected?'selected':''}" data-select-block="${i}">
    <div class="canvas-block-bar">
      <span class="canvas-block-type">${escapeHtml(labelMap[type] || type)}</span>
      <div class="canvas-block-actions">
        <button type="button" class="btn-icon" data-block-action="up" data-index="${i}" title="Subir">↑</button>
        <button type="button" class="btn-icon" data-block-action="down" data-index="${i}" title="Descer">↓</button>
        <button type="button" class="btn-icon danger" data-block-action="delete" data-index="${i}" title="Excluir">Excluir</button>
      </div>
    </div>
    <div class="canvas-block-body">${preview}</div>
  </div>`;
}
function resolveEmbedPreview(url) { const raw = String(url || '').trim(); if (!raw) return null; const yt = raw.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/); if (yt) return { type:'youtube', src:`https://www.youtube.com/embed/${yt[1]}` }; const vimeo = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/); if (vimeo) return { type:'vimeo', src:`https://player.vimeo.com/video/${vimeo[1]}` }; if (/\.mp4(\?|#|$)/i.test(raw)) return { type:'video', src: raw }; return { type:'iframe', src: raw }; }

function renderTabInspector() {
  const wrap = document.getElementById('tabBlockInspector'); if (!wrap) return;
  const t = getSelectedTab(); if (!t) { wrap.innerHTML = '<p class="admin-muted">Crie/seleciona uma aba.</p>'; return; }
  const b = (t.blocks || [])[_selectedBlockIndex];
  if (!b) { wrap.innerHTML = '<p class="admin-muted">Selecione um bloco no preview para editar.</p>'; return; }
  const type = b.type || 'text';
  let html = `<div class="field"><span>Tipo</span><input type="text" value="${escapeHtml(type)}" disabled></div>`;
  if (type === 'heading' || type === 'text') {
    html += `<label class="field"><span>${type === 'heading' ? 'Titulo' : 'Texto'}</span><textarea id="insValue" rows="${type==='text'?5:2}">${escapeHtml(b.value || '')}</textarea></label>`;
  } else if (type === 'image') {
    html += `<label class="field"><span>URL da imagem</span><input id="insUrl" type="url" value="${escapeHtml(b.url || '')}"></label>`;
    html += `<label class="field"><span>Upload de imagem</span><input id="insImageFile" type="file" accept="image/*"></label>`;
    html += `<div class="field"><span>Preview</span><div class="admin-image-preview"><img id="insImagePreview" src="${escapeHtml(b.url||'')}" alt="Preview" style="${b.url?'':'display:none;'}max-width:100%;max-height:180px;border-radius:10px;border:1px solid rgba(255,255,255,.08);object-fit:contain;"></div></div>`;
    html += `<label class="field"><span>Legenda</span><input id="insCaption" type="text" value="${escapeHtml(b.caption || '')}"></label>`;
    html += `<div class="admin-form-row"><label class="field"><span>Largura (px, opcional)</span><input id="insWidth" type="number" min="60" max="1600" value="${escapeHtml(b.width||'')}"></label><label class="field"><span>Altura (px, opcional)</span><input id="insHeight" type="number" min="60" max="1200" value="${escapeHtml(b.height||'')}"></label></div>`;
    html += `<label class="field"><span>Ajuste</span><select id="insFit"><option value="cover" ${b.fit!=='contain'?'selected':''}>Cobrir (cover)</option><option value="contain" ${b.fit==='contain'?'selected':''}>Conter (contain)</option></select></label>`;
  } else if (type === 'gallery') {
    const v = Array.isArray(b.urls) ? b.urls.join('\n') : (b.urls || '');
    html += `<label class="field"><span>URLs (uma por linha)</span><textarea id="insUrls" rows="5">${escapeHtml(v)}</textarea></label>`;
    html += `<label class="field"><span>Upload de imagens (varias)</span><input id="insGalleryFiles" type="file" accept="image/*" multiple></label>`;
    html += `<div class="admin-form-row"><label class="field"><span>Altura das imagens (px)</span><input id="insGalleryHeight" type="number" min="80" max="800" value="${escapeHtml(b.height||'')}"></label><label class="field"><span>Ajuste</span><select id="insGalleryFit"><option value="cover" ${b.fit!=='contain'?'selected':''}>Cobrir (cover)</option><option value="contain" ${b.fit==='contain'?'selected':''}>Conter (contain)</option></select></label></div>`;
  } else if (type === 'video') {
    html += `<label class="field"><span>URL do video (YouTube/Vimeo/MP4)</span><input id="insUrl" type="url" value="${escapeHtml(b.url || '')}"></label>`;
  } else if (type === 'button') {
    html += `<label class="field"><span>Texto do botao</span><input id="insLabel" type="text" value="${escapeHtml(b.label || '')}"></label>`;
    html += `<label class="field"><span>Link</span><input id="insUrl" type="url" value="${escapeHtml(b.url || '')}"></label>`;
  } else if (type === 'store') {
    html += `<label class="field"><span>Titulo do bloco</span><input id="insTitle" type="text" value="${escapeHtml(b.title || 'Itens a venda')}"></label>`;
    html += `<label class="field field-check"><input id="insShowPrice" type="checkbox" ${b.showPrice !== false ? 'checked' : ''}> <span>Mostrar preco</span></label>`;
    html += `<p class="admin-muted" style="margin-top:8px;">Os itens exibidos sao os cadastrados em "Itens a venda" vinculados a esta aba (ou sem vinculo).</p>`;
  } else if (type === 'products') {
    html += `<p class="admin-muted">Bloco antigo removido. Voce pode excluir.</p>`;
  }
  html += `<div class="admin-form-actions" style="margin-top:10px;"><button type="button" class="btn-primary btn-sm" id="insApplyBtn">Aplicar</button></div>`;
  wrap.innerHTML = html;
  const apply = document.getElementById('insApplyBtn'); if (apply) apply.addEventListener('click', applyInspectorToBlock);
  if (type === 'image') bindImageUpload('insImageFile', 'insUrl', 'insImagePreview', { maxDim: 1600, maxBytes: 2000000 });
  if (type === 'gallery') bindGalleryUpload('insGalleryFiles', 'insUrls');
}
function applyInspectorToBlock() {
  const t = getSelectedTab(); if (!t) return; const b = t.blocks[_selectedBlockIndex]; if (!b) return;
  const val = (id) => { const el = document.getElementById(id); return el ? el.value : undefined; };
  if (b.type === 'heading' || b.type === 'text') { const v = val('insValue'); if (v !== undefined) b.value = v; }
  if (b.type === 'image') {
    if (val('insUrl') !== undefined) b.url = val('insUrl');
    if (val('insCaption') !== undefined) b.caption = val('insCaption');
    const w = Number(val('insWidth') || 0) || 0;
    const h = Number(val('insHeight') || 0) || 0;
    b.width = w; b.height = h;
    const fit = val('insFit'); if (fit) b.fit = fit;
  }
  if (b.type === 'gallery') { if (val('insUrls') !== undefined) b.urls = String(val('insUrls')).split('\n').map(s=>s.trim()).filter(Boolean); }
  if (b.type === 'video') { if (val('insUrl') !== undefined) b.url = val('insUrl'); }
  if (b.type === 'button') { if (val('insLabel') !== undefined) b.label = val('insLabel'); if (val('insUrl') !== undefined) b.url = val('insUrl'); }
  if (b.type === 'store') { if (val('insTitle') !== undefined) b.title = val('insTitle'); const sp = document.getElementById('insShowPrice'); if (sp) b.showPrice = sp.checked; }
  renderTabCanvas(); renderTabInspector(); showToast('Bloco atualizado.', 'success');
  scheduleTabsSave(250);
}

function addBlock(type) {
  const t = getSelectedTab(); if (!t) { showToast('Crie uma aba primeiro.', 'error'); return; }
  const b = { type };
  if (type === 'heading') b.value = 'Novo titulo';
  if (type === 'text') b.value = 'Novo texto...';
  if (type === 'image') { b.url = ''; b.caption = ''; b.width = 0; b.height = 0; b.fit = 'cover'; }
  if (type === 'gallery') b.urls = [];
  if (type === 'video') b.url = '';
  if (type === 'button') { b.label = 'Saiba mais'; b.url = '#'; }
  if (type === 'store') { b.title = 'Itens a venda'; b.showPrice = true; }
  t.blocks = Array.isArray(t.blocks) ? t.blocks : [];
  t.blocks.push(b);
  _selectedBlockIndex = t.blocks.length - 1;
  renderTabsEditor();
  scheduleTabsSave(250);
}
function moveBlock(index, dir) {
  const t = getSelectedTab(); if (!t) return; const arr = t.blocks || []; const j = index + dir; if (index < 0 || index >= arr.length || j < 0 || j >= arr.length) return;
  const [item] = arr.splice(index, 1); arr.splice(j, 0, item); _selectedBlockIndex = j; renderTabsEditor();
  scheduleTabsSave(250);
}
function deleteBlock(index) {
  const t = getSelectedTab(); if (!t) return; if (!confirm('Remover este bloco?')) return;
  t.blocks.splice(index, 1); if (_selectedBlockIndex >= t.blocks.length) _selectedBlockIndex = t.blocks.length - 1; renderTabsEditor();
  scheduleTabsSave(250);
}
async function addTab() {
  const name = prompt('Nome da nova aba:'); if (!name) return;
  const t = { id: uid(), name: name.trim(), slug: slugify(name), enabled: true, backgroundImage: '', blocks: [] };
  _content.customTabs = Array.isArray(_content.customTabs) ? _content.customTabs : [];
  _content.customTabs.push(t);
  _selectedTabIndex = _content.customTabs.length - 1; _selectedBlockIndex = -1;
  fillStoreTabSelect(); renderTabsEditor();
  showToast('Aba criada.', 'success');
  scheduleTabsSave(200);
}
function normalizeFixedTabs() {
  // Unified tab manager: includes fixed tabs + custom tabs (for visibility/order/name)
  const fixedDefaults = [
    { id: "inicio", label: "Inicio", enabled: true, fixed: true, kind: "fixed" },
    { id: "perfil", label: "Meu perfil", enabled: true, fixed: true, kind: "fixed" }
  ];
  const custom = Array.isArray(_content?.customTabs) ? _content.customTabs : [];
  const customEntries = custom.map(t => ({
    id: String(t.id),
    label: String(t.name || "Aba").trim() || "Aba",
    enabled: t.enabled !== false,
    fixed: false,
    kind: "custom"
  }));
  const src = Array.isArray(_content?.siteTabs) ? _content.siteTabs : [];
  const known = [...fixedDefaults, ...customEntries];
  const ordered = [];
  (Array.isArray(src) ? src : []).forEach(t => {
    const k = known.find(x => x.id === String(t?.id || ""));
    if (!k || ordered.some(x => x.id === k.id)) return;
    ordered.push({ ...k, label: String(t.label || k.label).trim() || k.label, enabled: t.enabled !== false });
  });
  known.forEach(k => { if (!ordered.some(x => x.id === k.id)) ordered.push({ ...k }); });
  // keep only known ids
  _content.siteTabs = ordered.filter(x => known.some(k => k.id === x.id)).map(({id,label,enabled}) => ({id,label,enabled}));

  // Sync custom tab names/enabled from unified list
  if (Array.isArray(_content.customTabs)) {
    _content.customTabs = _content.customTabs.map(t => {
      const conf = _content.siteTabs.find(x => x.id === t.id);
      if (!conf) return t;
      return { ...t, name: conf.label || t.name, enabled: conf.enabled !== false };
    });
  }
}
async function saveTabsNow(opts = {}) {
  const { silent = false } = opts;
  if (!_content) return;
  syncTabMetaFromInputs();
  normalizeFixedTabs();
  if (_tabsSaveInFlight) { _tabsQueuedSave = true; return; }
  _tabsSaveInFlight = true;
  setSaveStatus('saving', 'Salvando abas...');
  try {
    await saveContent(_content);
    renderTabsPageList();
    renderFixedTabsManager();
  try { fillHeroTargetSelects(_content); } catch (_) {}
    fillStoreTabSelect();
    setSaveStatus('saved', `Salvo automaticamente às ${fmtTime()}`);
    if (!silent) showToast('Abas salvas.', 'success');
  } catch (err) {
    console.error(err);
    setSaveStatus('error', 'Erro ao salvar abas');
    showToast('Erro ao salvar abas.', 'error');
  } finally {
    _tabsSaveInFlight = false;
    if (_tabsQueuedSave) { _tabsQueuedSave = false; saveTabsNow({ silent: true }); }
  }
}
function scheduleTabsSave(delay = 800) {
  if (_suppressAutosave || !_content) return;
  clearTimeout(_tabsSaveTimer);
  setSaveStatus('pending', 'Alterações pendentes...');
  _tabsSaveTimer = setTimeout(() => { saveTabsNow({ silent: true }); }, delay);
}
async function saveTabs() {
  clearTimeout(_tabsSaveTimer);
  return saveTabsNow({ silent: false });
}
function slugify(name) { return String(name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'aba'; }
async function deleteSelectedTab() {
  const t = getSelectedTab();
  if (!t) { showToast('Nenhuma aba selecionada.', 'error'); return; }
  if (!confirm(`Excluir a aba "${t.name || 'Aba'}"?`)) return;
  _content.customTabs = (_content.customTabs || []).filter((_, i) => i !== _selectedTabIndex);
  if (_selectedTabIndex >= _content.customTabs.length) _selectedTabIndex = Math.max(0, _content.customTabs.length - 1);
  _selectedBlockIndex = -1;
  renderTabsEditor();
  fillStoreTabSelect();
  showToast('Aba excluida.', 'success');
  scheduleTabsSave(200);
}
function syncTabMetaFromInputs() {
  const t = getSelectedTab(); if (!t) return;
  t.name = document.getElementById('tabNameInput')?.value.trim() || t.name || 'Aba';
  t.slug = slugify(t.name);
  t.backgroundImage = document.getElementById('tabBgInput')?.value.trim() || '';
  const en = document.getElementById('tabEnabledInput');
  if (en) t.enabled = !!en.checked;
}
function moveSelectedTab(dir) {
  const tabs = Array.isArray(_content?.customTabs) ? _content.customTabs : [];
  const i = _selectedTabIndex;
  const j = i + dir;
  if (i < 0 || i >= tabs.length || j < 0 || j >= tabs.length) return;
  syncTabMetaFromInputs();
  const [item] = tabs.splice(i, 1);
  tabs.splice(j, 0, item);
  _selectedTabIndex = j;
  renderTabsEditor();
  scheduleTabsSave(300);
}
function bindTabsEditor() {
  document.getElementById('addTabBtn')?.addEventListener('click', addTab);
  document.getElementById('saveTabsBtn')?.addEventListener('click', saveTabs);
  document.getElementById('deleteTabBtn')?.addEventListener('click', deleteSelectedTab);
  document.getElementById('moveTabUpBtn')?.addEventListener('click', () => moveSelectedTab(-1));
  document.getElementById('moveTabDownBtn')?.addEventListener('click', () => moveSelectedTab(1));
  document.getElementById('tabNameInput')?.addEventListener('input', (e) => {
    const t = getSelectedTab(); if (!t) return;
    t.name = e.target.value;
    const active = document.querySelector('.tabs-page-item.active .tabs-page-item-name');
    if (active) active.textContent = t.name || 'Aba';
    scheduleTabsSave();
  });
  document.getElementById('tabBgInput')?.addEventListener('input', (e) => { const t = getSelectedTab(); if (t) t.backgroundImage = e.target.value; scheduleTabsSave(); });
  document.getElementById('tabEnabledInput')?.addEventListener('change', (e) => { const t = getSelectedTab(); if (t) { t.enabled = !!e.target.checked; renderTabsPageList(); scheduleTabsSave(200); } });
  document.querySelectorAll('[data-add-block]').forEach(btn => btn.addEventListener('click', () => addBlock(btn.getAttribute('data-add-block'))));
}
// ---- Content form ----
function readImageFileAsDataUrl(file, { maxDim = 1600, quality = 0.86, maxBytes = 2500000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("Arquivo invalido"));
    if (!file.type || !file.type.startsWith("image/")) return reject(new Error("Selecione um arquivo de imagem."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem invalida."));
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0,0,width,height);
        ctx.drawImage(img, 0, 0, width, height);
        let out = canvas.toDataURL("image/jpeg", quality);
        if (out.length * 0.75 > maxBytes) out = canvas.toDataURL("image/jpeg", 0.72);
        if (out.length * 0.75 > maxBytes) out = canvas.toDataURL("image/jpeg", 0.6);
        resolve(out);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

async function bindGalleryUpload(inputId, textareaId) {
  const input = document.getElementById(inputId);
  const ta = document.getElementById(textareaId);
  if (!input || !ta || input.dataset.bound === "1") return;
  input.dataset.bound = "1";
  input.addEventListener("change", async () => {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    try {
      const urls = [];
      for (const file of files) {
        const dataUrl = await readImageFileAsDataUrl(file, { maxDim: 1400, maxBytes: 1200000, quality: 0.82 });
        urls.push(dataUrl);
      }
      const existing = String(ta.value || "").split(/\n/).map(s => s.trim()).filter(Boolean);
      ta.value = existing.concat(urls).join("\n");
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      ta.dispatchEvent(new Event("change", { bubbles: true }));
      showToast("Imagens adicionadas na galeria.", "success");
    } catch (err) {
      console.error(err);
      showToast(err.message || "Erro ao carregar imagens.", "error");
    } finally {
      input.value = "";
    }
  });
}

async function bindImageUpload(inputId, targetInputId, previewImgId, opts = {}) {
  const input = document.getElementById(inputId);
  const target = document.getElementById(targetInputId);
  const preview = previewImgId ? document.getElementById(previewImgId) : null;
  if (!input || input.dataset.bound === "1") return;
  input.dataset.bound = "1";
  const syncPreview = () => {
    if (!preview) return;
    const url = (target?.value || "").trim();
    if (url) { preview.src = url; preview.style.display = ""; } else { preview.removeAttribute("src"); preview.style.display = "none"; }
  };
  if (target && preview && target.dataset.previewBound !== "1") {
    target.dataset.previewBound = "1";
    target.addEventListener("input", syncPreview);
    target.addEventListener("change", syncPreview);
  }
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, opts);
      if (target) {
        target.value = dataUrl;
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
      }
      syncPreview();
      showToast("Imagem carregada.", "success");
    } catch (err) {
      console.error(err);
      showToast(err.message || "Erro ao carregar imagem.", "error");
    } finally {
      input.value = "";
    }
  });
  syncPreview();
}

function renderHeroStatsEditor() {
  const wrap = document.getElementById("heroStatsEditor");
  if (!wrap) return;
  _content.hero = _content.hero || {};
  const stats = Array.isArray(_content.hero.stats) ? _content.hero.stats.slice(0,3) : [];
  while (stats.length < 3) stats.push({ id: uid(), number: "", label: "" });
  _content.hero.stats = stats;
  wrap.innerHTML = stats.map((s, i) => `
    <label class="field"><span>Stat ${i+1} - Numero</span><input type="text" data-hero-stat-num="${i}" value="${escapeHtml(s.number || "")}"></label>
    <label class="field"><span>Stat ${i+1} - Texto</span><input type="text" data-hero-stat-label="${i}" value="${escapeHtml(s.label || "")}"></label>
  `).join("");
  wrap.querySelectorAll("[data-hero-stat-num]").forEach(inp => inp.addEventListener("input", e => { const i=Number(e.target.dataset.heroStatNum); if (_content.hero.stats[i]) _content.hero.stats[i].number = e.target.value; scheduleContentSave(); }));
  wrap.querySelectorAll("[data-hero-stat-label]").forEach(inp => inp.addEventListener("input", e => { const i=Number(e.target.dataset.heroStatLabel); if (_content.hero.stats[i]) _content.hero.stats[i].label = e.target.value; scheduleContentSave(); }));
}

function renderChecklistEditor() {
  const wrap = document.getElementById("heroChecklistEditor");
  if (!wrap) return;
  _content.hero = _content.hero || {};
  const list = Array.isArray(_content.hero.cardChecklist) ? _content.hero.cardChecklist : [];
  if (!list.length) { wrap.innerHTML = '<div class="admin-empty">Nenhum item no checklist.</div>'; }
  else {
    wrap.innerHTML = list.map((item, i) => `
      <div class="admin-item-card">
        <div class="admin-item-card-top"><span class="admin-pill">Item ${i+1}</span></div>
        <div class="admin-form-row">
          <label class="field"><span>Texto</span><input type="text" data-check-text="${item.id}" value="${escapeHtml(item.text || "")}"></label>
          <div class="field" style="max-width:140px;"><span>&nbsp;</span><button type="button" class="btn-danger btn-sm" data-check-del="${item.id}">Remover</button></div>
        </div>
      </div>`).join("");
  }
  wrap.querySelectorAll("[data-check-text]").forEach(inp => inp.addEventListener("input", e => {
    const it = (_content.hero.cardChecklist || []).find(x => x.id === e.target.dataset.checkText); if (it) it.text = e.target.value;
    scheduleContentSave();
  }));
  wrap.querySelectorAll("[data-check-del]").forEach(btn => btn.addEventListener("click", () => {
    _content.hero.cardChecklist = (_content.hero.cardChecklist || []).filter(x => x.id !== btn.dataset.checkDel);
    renderChecklistEditor();
    scheduleContentSave(300);
  }));
}

function renderHeroAvatarsEditor() {
  const wrap = document.getElementById("heroAvatarsEditor");
  if (!wrap) return;
  _content.hero = _content.hero || {};
  const list = Array.isArray(_content.hero.cardAvatars) ? _content.hero.cardAvatars : [];
  _content.hero.cardAvatars = list;
  if (!list.length) {
    wrap.innerHTML = '<div class="admin-empty">Nenhum avatar. Adicione um avatar para aparecer no rodapé do card.</div>';
  } else {
    wrap.innerHTML = list.map((a, i) => `
      <div class="admin-item-card">
        <div class="admin-item-card-top"><span class="admin-pill">Avatar ${i + 1}</span></div>
        <div class="admin-form-row">
          <label class="field" style="max-width:140px;"><span>Inicial/Texto</span><input type="text" data-avatar-initial="${a.id}" value="${escapeHtml(a.initial || a.label || "")}" maxlength="3"></label>
          <label class="field" style="max-width:180px;"><span>Cor de fundo</span><input type="color" data-avatar-color="${a.id}" value="${escapeHtml(a.color || '#6c5ce7')}"></label>
          <div class="field" style="max-width:140px;"><span>&nbsp;</span><button type="button" class="btn-danger btn-sm" data-avatar-del="${a.id}">Remover</button></div>
        </div>
        <label class="field"><span>Imagem (URL, opcional)</span><input type="url" data-avatar-image="${a.id}" value="${escapeHtml(a.image || "")}" placeholder="https://..."></label>
        <label class="field"><span>Upload da imagem</span><input type="file" accept="image/*" data-avatar-upload="${a.id}"></label>
        <div class="field"><span>Preview</span><div class="admin-image-preview"><img data-avatar-preview="${a.id}" src="${escapeHtml(a.image || '')}" alt="Preview avatar" style="${a.image ? '' : 'display:none;'}max-width:72px;max-height:72px;border-radius:999px;border:1px solid rgba(255,255,255,.08);object-fit:cover;"></div></div>
      </div>`).join('');
  }

  wrap.querySelectorAll('[data-avatar-initial]').forEach(inp => inp.addEventListener('input', (e) => {
    const it = (_content.hero.cardAvatars || []).find(x => x.id === e.target.dataset.avatarInitial);
    if (it) { it.initial = e.target.value; it.label = e.target.value; }
    scheduleContentSave();
  }));
  wrap.querySelectorAll('[data-avatar-color]').forEach(inp => inp.addEventListener('input', (e) => {
    const it = (_content.hero.cardAvatars || []).find(x => x.id === e.target.dataset.avatarColor);
    if (it) it.color = e.target.value;
    scheduleContentSave();
  }));
  wrap.querySelectorAll('[data-avatar-image]').forEach(inp => inp.addEventListener('input', (e) => {
    const id = e.target.dataset.avatarImage;
    const it = (_content.hero.cardAvatars || []).find(x => x.id === id);
    if (it) it.image = e.target.value.trim();
    const prev = wrap.querySelector(`[data-avatar-preview="${CSS.escape(id)}"]`);
    if (prev) {
      const url = e.target.value.trim();
      if (url) { prev.src = url; prev.style.display = ''; }
      else { prev.removeAttribute('src'); prev.style.display = 'none'; }
    }
    scheduleContentSave();
  }));
  wrap.querySelectorAll('[data-avatar-upload]').forEach(inp => inp.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    const id = e.target.dataset.avatarUpload;
    if (!file || !id) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, { maxDim: 256, maxBytes: 250000, quality: 0.86 });
      const it = (_content.hero.cardAvatars || []).find(x => x.id === id);
      if (it) it.image = dataUrl;
      const textInput = wrap.querySelector(`[data-avatar-image="${CSS.escape(id)}"]`);
      if (textInput) textInput.value = dataUrl;
      const prev = wrap.querySelector(`[data-avatar-preview="${CSS.escape(id)}"]`);
      if (prev) { prev.src = dataUrl; prev.style.display = ''; }
      scheduleContentSave(200);
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Erro ao carregar imagem do avatar.', 'error');
    } finally {
      e.target.value = '';
    }
  }));
  wrap.querySelectorAll('[data-avatar-del]').forEach(btn => btn.addEventListener('click', () => {
    _content.hero.cardAvatars = (_content.hero.cardAvatars || []).filter(x => x.id !== btn.dataset.avatarDel);
    renderHeroAvatarsEditor();
    scheduleContentSave(200);
  }));
}

function renderFeaturesEditor() {
  const wrap = document.getElementById("featuresEditor");
  if (!wrap) return;
  const list = Array.isArray(_content.features) ? _content.features : [];
  if (!list.length) { wrap.innerHTML = '<div class="admin-empty">Nenhum card de destaque.</div>'; }
  else {
    wrap.innerHTML = list.map((f, i) => `
      <div class="admin-item-card">
        <div class="admin-item-card-top"><span class="admin-pill">Card ${i+1}</span></div>
        <div class="admin-form-row">
          <label class="field" style="max-width:140px;"><span>Icone</span><input type="text" data-feature-icon="${f.id}" value="${escapeHtml(f.icon || "")}"></label>
          <label class="field"><span>Titulo</span><input type="text" data-feature-title="${f.id}" value="${escapeHtml(f.title || "")}"></label>
        </div>
        <label class="field"><span>Texto</span><textarea rows="2" data-feature-text="${f.id}">${escapeHtml(f.text || f.description || "")}</textarea></label>
        <div class="admin-item-card-actions"><button type="button" class="btn-danger btn-sm" data-feature-del="${f.id}">Remover</button></div>
      </div>`).join("");
  }
  wrap.querySelectorAll("[data-feature-icon]").forEach(inp => inp.addEventListener("input", e => { const it = (_content.features||[]).find(x=>x.id===e.target.dataset.featureIcon); if(it) it.icon = e.target.value; scheduleContentSave(); }));
  wrap.querySelectorAll("[data-feature-title]").forEach(inp => inp.addEventListener("input", e => { const it = (_content.features||[]).find(x=>x.id===e.target.dataset.featureTitle); if(it) it.title = e.target.value; scheduleContentSave(); }));
  wrap.querySelectorAll("[data-feature-text]").forEach(inp => inp.addEventListener("input", e => { const it = (_content.features||[]).find(x=>x.id===e.target.dataset.featureText); if(it) { it.text = e.target.value; it.description = e.target.value; } scheduleContentSave(); }));
  wrap.querySelectorAll("[data-feature-del]").forEach(btn => btn.addEventListener("click", () => { _content.features = (_content.features||[]).filter(x=>x.id!==btn.dataset.featureDel); renderFeaturesEditor(); scheduleContentSave(300); }));
}

function normalizeHeroTargetValue(urlOrTarget) {
  const raw = String(urlOrTarget || '').trim();
  if (!raw) return 'contato';
  if (raw === '#') return 'contato';
  if (raw.startsWith('#tab-')) return raw.slice(5);
  if (raw.startsWith('#')) raw = raw;
  let v = raw.startsWith('#') ? raw.slice(1) : raw;
  if (!v) return 'contato';
  if (v === 'catalogo') return 'contato'; // seção removida
  return v;
}
function getHeroTargetOptions(content) {
  const c = content || _content || {};
  const opts = [
    { value: 'contato', label: 'Contato (seção da página inicial)' },
    { value: 'inicio', label: 'Início (topo da página)' },
    { value: 'perfil', label: 'Meu perfil (aba)' }
  ];
  const tabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  tabs.filter(t => t && (t.name || t.id)).forEach(t => {
    const id = String(t.id || t.slug || '').trim();
    if (!id) return;
    opts.push({ value: id, label: `Aba: ${t.name || id}` });
  });
  // de-dup
  const seen = new Set();
  return opts.filter(o => { if (seen.has(o.value)) return false; seen.add(o.value); return true; });
}
function fillHeroTargetSelects(content) {
  const opts = getHeroTargetOptions(content);
  ['contentHeroPrimaryTarget','contentHeroSecondaryTarget'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = opts.map(o => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join('');
    if (current && opts.some(o => o.value === current)) sel.value = current;
  });
}
function heroActionToUrl(action, target, externalUrl, fallback = '#contato') {
  if (action === 'cart') return '#';
  if (action === 'external') {
    const u = String(externalUrl || '').trim();
    return u || fallback;
  }
  const t = String(target || '').trim();
  if (!t) return fallback;
  if (t === 'contato') return '#contato';
  if (t === 'inicio') return '#inicio';
  if (t === 'perfil') return '#tab-perfil';
  // custom tab: use hash with tab id to be handled by script
  if (t.startsWith('#')) return t;
  return `#tab-${t}`;
}
function syncHeroActionFields() {
  const pairs = [
    { action:'contentHeroPrimaryAction', target:'contentHeroPrimaryTarget', url:'contentHeroPrimaryUrl' },
    { action:'contentHeroSecondaryAction', target:'contentHeroSecondaryTarget', url:'contentHeroSecondaryUrl' },
  ];
  pairs.forEach(p => {
    const action = document.getElementById(p.action)?.value || 'link';
    const target = document.getElementById(p.target)?.closest('.field');
    const url = document.getElementById(p.url)?.closest('.field');
    if (target) target.style.display = (action === 'link') ? '' : 'none';
    if (url) url.style.display = (action === 'external') ? '' : 'none';
  });
}
function fillContentForm() {
  _suppressAutosave = true;
  const c = _content || {};
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
  const setCheck = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
  set('contentBrandName', c.brand?.name || '');
  set('contentMetaTitle', c.meta?.title || '');
  set('contentAccent', c.theme?.accent || '');
  set('contentBg', c.theme?.background || '');
  set('contentHeroEyebrow', c.hero?.eyebrow || '');
  set('contentHeroPrefix', c.hero?.titlePrefix || '');
  set('contentHeroHighlight', c.hero?.highlight || '');
  set('contentHeroSubtitle', c.hero?.subtitle || '');
  set('contentHeroPrimary', c.hero?.primaryButton || '');
  const pAction = c.hero?.primaryAction || ((c.hero?.primaryButtonUrl || '').startsWith('http') ? 'external' : 'link');
  set('contentHeroPrimaryAction', pAction);
  set('contentHeroPrimaryUrl', (c.hero?.primaryButtonUrl || '').startsWith('http') ? (c.hero?.primaryButtonUrl || '') : '');
  set('contentHeroSecondary', c.hero?.secondaryButton || '');
  const sAction = c.hero?.secondaryAction || ((c.hero?.secondaryButtonUrl || '').includes('cart') ? 'cart' : ((c.hero?.secondaryButtonUrl || '').startsWith('http') ? 'external' : 'link'));
  set('contentHeroSecondaryAction', sAction);
  set('contentHeroSecondaryUrl', (c.hero?.secondaryButtonUrl || '').startsWith('http') ? (c.hero?.secondaryButtonUrl || '') : '');
  fillHeroTargetSelects(c);
  set('contentHeroPrimaryTarget', c.hero?.primaryTarget || normalizeHeroTargetValue(c.hero?.primaryButtonUrl || '#contato'));
  set('contentHeroSecondaryTarget', c.hero?.secondaryTarget || normalizeHeroTargetValue(c.hero?.secondaryButtonUrl || '#contato'));
  syncHeroActionFields();
  set('contentLogoUrl', c.brand?.logoUrl || '');
  set('contentLogoSize', c.brand?.logoSize || '');
  set('contentHeroBg', c.hero?.backgroundImage || '');
  set('contentIntroVideoUrl', c.intro?.videoUrl || '');
  set('contentIntroLoadingText', c.intro?.loadingText || '');
  setCheck('contentIntroEnabled', c.intro?.enabled !== false);
  set('contentCtaTitle', c.contact?.ctaTitle || '');
  set('contentCtaButton', c.contact?.ctaButton || '');
  set('contentCtaText', c.contact?.ctaText || '');
  set('contentFooterCopyright', c.footer?.copyright || '');
  set('contentFooterNote', c.footer?.note || '');

  const ccfg = c.checkout || {};
  set('checkoutRequireName', ccfg.requireName === false ? 'false' : 'true');
  set('checkoutAskContact', ccfg.askContact ? 'true' : 'false');
  set('checkoutRequireContact', ccfg.requireContact ? 'true' : 'false');
  set('checkoutNameLabel', ccfg.nameLabel || 'Nome');
  set('checkoutNamePlaceholder', ccfg.namePlaceholder || 'Seu nome');
  set('checkoutContactLabel', ccfg.contactLabel || 'WhatsApp / contato');
  set('checkoutContactPlaceholder', ccfg.contactPlaceholder || '(00) 00000-0000');

  set('contentHeroCardStatus', c.hero?.card?.status || '');
  set('contentHeroCardTitle', c.hero?.card?.title || '');
  set('contentHeroCardText', c.hero?.card?.text || '');
  set('contentHeroCardFooter', c.hero?.card?.footer || '');
  const hs = { ...(window.CARD_STYLE_DEFAULTS || {}), ...((c.hero?.card?.style) || {}) };
  set('heroCardStyleBgStart', hs.backgroundStart);
  set('heroCardStyleBgEnd', hs.backgroundEnd);
  set('heroCardStyleBorderColor', hs.borderColor);
  set('heroCardStyleBorderWidth', hs.borderWidth ?? 1);
  set('heroCardStyleBorderRadius', hs.borderRadius ?? 22);
  set('heroCardStyleTitleColor', hs.titleColor);
  set('heroCardStyleTextColor', hs.textColor);
  set('heroCardStyleFooterColor', hs.footerColor);
  set('heroCardStyleStatusColor', hs.statusColor);
  set('heroCardStyleStatusBg', hs.statusBackground);
  set('heroCardStyleStatusBorder', hs.statusBorderColor);
  set('heroCardStyleStatusDot', hs.statusDotColor);
  set('heroCardStyleCheckColor', hs.checkColor);
  set('heroCardStyleCheckBg', hs.checkBackground);
  set('heroCardStyleCheckText', hs.checkTextColor);
  set('heroCardStyleAvatarBorder', hs.avatarBorderColor);
  setCheck('contentShowHeroCard', c.visibility?.heroCard !== false);
  setCheck('contentShowHeroStats', c.visibility?.stats !== false);
  setCheck('contentShowFeaturesSection', c.visibility?.featuresSection !== false && c.visibility?.features !== false);
  set('contentFeaturesEyebrow', c.featuresSection?.eyebrow || 'Por que nos escolher');
  set('contentFeaturesTitle', c.featuresSection?.title || 'Atendimento que faz a diferenca');
  set('contentFeaturesSubtitle', c.featuresSection?.subtitle || 'Trabalhamos com foco em qualidade, prazo e confianca.');
  renderHeroStatsEditor();
  renderChecklistEditor();
  renderFeaturesEditor();
  renderCouponsAdmin();
  setTimeout(() => { _suppressAutosave = false; setSaveStatus('idle', 'Auto-save ativo'); }, 0);
}
function setSaveStatus(state, text) {
  const el = saveStatusEl || document.getElementById('adminSaveStatus');
  if (!el) return;
  el.dataset.state = state;
  el.textContent = text;
}
function fmtTime(d = new Date()) {
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function collectContentFormIntoState() {
  const v = (id) => document.getElementById(id)?.value ?? '';
  _content.brand = _content.brand || {}; _content.meta = _content.meta || {}; _content.theme = _content.theme || {}; _content.hero = _content.hero || {}; _content.hero.card = _content.hero.card || {}; _content.contact = _content.contact || {}; _content.footer = _content.footer || {}; _content.intro = _content.intro || {}; _content.checkout = _content.checkout || {}; _content.visibility = _content.visibility || {}; _content.featuresSection = _content.featuresSection || {}; _content.servicesSection = _content.servicesSection || {};
  _content.brand.name = v('contentBrandName').trim();
  _content.meta.title = v('contentMetaTitle').trim();
  _content.theme.accent = v('contentAccent').trim();
  _content.theme.background = v('contentBg').trim();
  _content.hero.eyebrow = v('contentHeroEyebrow').trim();
  _content.hero.titlePrefix = v('contentHeroPrefix').trim();
  _content.hero.highlight = v('contentHeroHighlight').trim();
  _content.hero.subtitle = v('contentHeroSubtitle').trim();
  _content.hero.primaryButton = v('contentHeroPrimary').trim();
  _content.hero.primaryAction = (v('contentHeroPrimaryAction') || 'link');
  _content.hero.primaryTarget = v('contentHeroPrimaryTarget') || 'contato';
  _content.hero.primaryButtonUrl = heroActionToUrl(_content.hero.primaryAction, _content.hero.primaryTarget, v('contentHeroPrimaryUrl'), '#contato');

  _content.hero.secondaryButton = v('contentHeroSecondary').trim();
  _content.hero.secondaryAction = (v('contentHeroSecondaryAction') || 'cart');
  _content.hero.secondaryTarget = v('contentHeroSecondaryTarget') || 'contato';
  _content.hero.secondaryButtonUrl = heroActionToUrl(_content.hero.secondaryAction, _content.hero.secondaryTarget, v('contentHeroSecondaryUrl'), '#contato');  _content.brand.logoUrl = v('contentLogoUrl').trim();
  _content.brand.logoSize = Number(v('contentLogoSize') || 0) || 0;
  _content.hero.backgroundImage = v('contentHeroBg').trim();
  _content.intro.videoUrl = v('contentIntroVideoUrl').trim();
  _content.intro.loadingText = v('contentIntroLoadingText').trim();
  _content.intro.enabled = !!document.getElementById('contentIntroEnabled')?.checked;
  _content.contact.ctaTitle = v('contentCtaTitle').trim();
  _content.contact.ctaButton = v('contentCtaButton').trim();
  _content.contact.ctaText = v('contentCtaText').trim();
  _content.footer.copyright = v('contentFooterCopyright').trim();
  _content.footer.note = v('contentFooterNote').trim();

  const askContact = v('checkoutAskContact') === 'true';
  _content.checkout.requireName = v('checkoutRequireName') !== 'false';
  _content.checkout.askContact = askContact;
  _content.checkout.requireContact = askContact && v('checkoutRequireContact') === 'true';
  _content.checkout.nameLabel = v('checkoutNameLabel').trim() || 'Nome';
  _content.checkout.namePlaceholder = v('checkoutNamePlaceholder').trim() || 'Seu nome';
  _content.checkout.contactLabel = v('checkoutContactLabel').trim() || 'WhatsApp / contato';
  _content.checkout.contactPlaceholder = v('checkoutContactPlaceholder').trim() || '(00) 00000-0000';

  _content.hero.card.status = v('contentHeroCardStatus').trim();
  _content.hero.card.title = v('contentHeroCardTitle').trim();
  _content.hero.card.text = v('contentHeroCardText').trim();
  _content.hero.card.footer = v('contentHeroCardFooter').trim();
  _content.hero.card.style = {
    ...(window.CARD_STYLE_DEFAULTS || {}),
    ...(_content.hero.card.style || {}),
    backgroundStart: v('heroCardStyleBgStart') || (window.CARD_STYLE_DEFAULTS || {}).backgroundStart,
    backgroundEnd: v('heroCardStyleBgEnd') || (window.CARD_STYLE_DEFAULTS || {}).backgroundEnd,
    borderColor: v('heroCardStyleBorderColor') || (window.CARD_STYLE_DEFAULTS || {}).borderColor,
    borderWidth: Math.max(0, Number(v('heroCardStyleBorderWidth') || 0) || 0),
    borderRadius: Math.max(0, Number(v('heroCardStyleBorderRadius') || 0) || 0),
    titleColor: v('heroCardStyleTitleColor') || (window.CARD_STYLE_DEFAULTS || {}).titleColor,
    textColor: v('heroCardStyleTextColor') || (window.CARD_STYLE_DEFAULTS || {}).textColor,
    footerColor: v('heroCardStyleFooterColor') || (window.CARD_STYLE_DEFAULTS || {}).footerColor,
    statusColor: v('heroCardStyleStatusColor') || (window.CARD_STYLE_DEFAULTS || {}).statusColor,
    statusBackground: v('heroCardStyleStatusBg') || (window.CARD_STYLE_DEFAULTS || {}).statusBackground,
    statusBorderColor: v('heroCardStyleStatusBorder') || (window.CARD_STYLE_DEFAULTS || {}).statusBorderColor,
    statusDotColor: v('heroCardStyleStatusDot') || (window.CARD_STYLE_DEFAULTS || {}).statusDotColor,
    checkColor: v('heroCardStyleCheckColor') || (window.CARD_STYLE_DEFAULTS || {}).checkColor,
    checkBackground: v('heroCardStyleCheckBg') || (window.CARD_STYLE_DEFAULTS || {}).checkBackground,
    checkTextColor: v('heroCardStyleCheckText') || (window.CARD_STYLE_DEFAULTS || {}).checkTextColor,
    avatarBorderColor: v('heroCardStyleAvatarBorder') || (window.CARD_STYLE_DEFAULTS || {}).avatarBorderColor
  };
  _content.visibility.heroCard = !!document.getElementById('contentShowHeroCard')?.checked;
  _content.visibility.stats = !!document.getElementById('contentShowHeroStats')?.checked;
  _content.visibility.featuresSection = !!document.getElementById('contentShowFeaturesSection')?.checked;
  _content.visibility.features = _content.visibility.featuresSection;
  _content.featuresSection.eyebrow = v('contentFeaturesEyebrow').trim();
  _content.featuresSection.title = v('contentFeaturesTitle').trim();
  _content.featuresSection.subtitle = v('contentFeaturesSubtitle').trim();
}
async function saveContentNow(opts = {}) {
  const { silent = false, origin = 'content' } = opts;
  if (!_content) return;
  collectContentFormIntoState();
  if (_contentSaveInFlight) { _contentQueuedSave = true; return; }
  _contentSaveInFlight = true;
  setSaveStatus('saving', 'Salvando...');
  try {
    await saveContent(_content);
    syncBrand();
    setSaveStatus('saved', `Salvo automaticamente às ${fmtTime()}`);
    if (!silent) showToast('Conteúdo salvo.', 'success');
  } catch (err) {
    console.error(err);
    setSaveStatus('error', 'Erro ao salvar');
    showToast('Erro ao salvar conteúdo.', 'error');
  } finally {
    _contentSaveInFlight = false;
    if (_contentQueuedSave) { _contentQueuedSave = false; saveContentNow({ silent: true }); }
  }
}
function bindContentAutosave() {
  const root = document.getElementById('sectionContent');
  if (!root || root.dataset.autosaveBound === '1') return;
  root.dataset.autosaveBound = '1';
  const onChange = (e) => {
    if (_suppressAutosave || !_content) return;
    const t = e && e.target;
    if (t && t.id && (t.id.startsWith('contentHeroPrimary') || t.id.startsWith('contentHeroSecondary'))) {
      syncHeroActionFields();
      if (String(t.id).endsWith('Action') || String(t.id).endsWith('Target')) fillHeroTargetSelects(_content);
    }
    const quick = t && (t.tagName === 'SELECT' || t.type === 'checkbox' || t.type === 'color' || t.type === 'range');
    scheduleContentSave(quick ? 150 : 700);
  };
  root.addEventListener('input', onChange);
  root.addEventListener('change', onChange);
  // initial state
  try { syncHeroActionFields(); } catch (_) {}
}
function scheduleContentSave(delay = 900) {
  if (_suppressAutosave || !_content) return;
  clearTimeout(_contentSaveTimer);
  setSaveStatus('pending', 'Alterações pendentes...');
  _contentSaveTimer = setTimeout(() => { saveContentNow({ silent: true }); }, delay);
}
async function saveContentForm() {
  clearTimeout(_contentSaveTimer);
  return saveContentNow({ silent: false });
}
// ---- Bindings / init ----
let _editingCouponId = null;

function renderCouponsAdmin() {
  const list = document.getElementById("couponsAdminList");
  if (!list) return;
  const items = Array.isArray(_content?.coupons) ? _content.coupons : [];
  if (!items.length) { list.innerHTML = "<div class=\"admin-empty\">Nenhum cupom cadastrado. Crie um cupom para usar no carrinho.</div>"; return; }
  list.innerHTML = items.map(cp => {
    const isFixed = cp.type === "fixed";
    const val = isFixed ? `R$ ${Number(cp.value||0).toFixed(2)}` : `${Number(cp.value||0)}%`;
    const min = Number(cp.minSubtotal||0) > 0 ? `Minimo: R$ ${Number(cp.minSubtotal).toFixed(2)}` : "Sem valor minimo";
    const status = cp.active === false ? "Inativo" : "Ativo";
    const statusClass = cp.active === false ? "is-danger" : "is-ok";
    return `<div class="admin-item-card">
      <div class="admin-item-card-top">
        <span class="admin-pill">${escapeHtml(cp.code || "CUPOM")}</span>
        <span class="admin-price">${escapeHtml(val)}</span>
      </div>
      <div class="admin-item-card-title"><span class="status-badge ${statusClass}">${escapeHtml(status)}</span> <span class="admin-muted" style="margin-left:8px;">${isFixed ? "Valor fixo" : "Percentual"}</span></div>
      <p class="admin-item-card-desc">${escapeHtml(min)}</p>
      <div class="admin-item-card-actions">
        <button type="button" class="btn-secondary btn-sm" data-edit-coupon="${escapeHtml(cp.id)}">Editar</button>
        <button type="button" class="btn-danger btn-sm" data-delete-coupon="${escapeHtml(cp.id)}">Excluir</button>
      </div>
    </div>`;
  }).join("");
  list.querySelectorAll("[data-edit-coupon]").forEach(btn => btn.addEventListener("click", () => startEditCoupon(btn.getAttribute("data-edit-coupon"))));
  list.querySelectorAll("[data-delete-coupon]").forEach(btn => btn.addEventListener("click", () => handleDeleteCoupon(btn.getAttribute("data-delete-coupon"))));
}
function startEditCoupon(id) {
  const cp = (_content.coupons || []).find(x => x.id === id);
  if (!cp) return;
  _editingCouponId = id;
  const set = (eid, val) => { const el = document.getElementById(eid); if (el) el.value = val; };
  set("couponId", cp.id);
  set("couponCode", cp.code || "");
  set("couponType", cp.type || "percent");
  set("couponValue", cp.value ?? 0);
  set("couponMinSubtotal", cp.minSubtotal ?? 0);
  set("couponActive", cp.active === false ? "false" : "true");
  const btn = document.getElementById("couponSubmitBtn"); if (btn) btn.textContent = "Salvar cupom";
  const cancel = document.getElementById("couponCancelBtn"); if (cancel) cancel.style.display = "";
}

function resetCouponForm() {
  _editingCouponId = null;
  ["couponId","couponCode","couponValue","couponMinSubtotal"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  const t = document.getElementById("couponType"); if (t) t.value = "percent";
  const a = document.getElementById("couponActive"); if (a) a.value = "true";
  const btn = document.getElementById("couponSubmitBtn"); if (btn) btn.textContent = "Adicionar cupom";
  const cancel = document.getElementById("couponCancelBtn"); if (cancel) cancel.style.display = "none";
  const fb = document.getElementById("couponFormFeedback"); if (fb) { fb.textContent = ""; fb.className = "form-feedback"; }
}

async function handleCouponSubmit(e) {
  e.preventDefault();
  const code = (document.getElementById("couponCode")?.value || "").trim().toUpperCase();
  if (!code) return;
  const coupon = {
    id: _editingCouponId || uid(),
    code,
    type: document.getElementById("couponType")?.value === "fixed" ? "fixed" : "percent",
    value: Math.max(0, Number(document.getElementById("couponValue")?.value || 0) || 0),
    minSubtotal: Math.max(0, Number(document.getElementById("couponMinSubtotal")?.value || 0) || 0),
    active: document.getElementById("couponActive")?.value !== "false"
  };
  const list = Array.isArray(_content.coupons) ? _content.coupons.slice() : [];
  const dup = list.find(x => x.code === coupon.code && x.id !== coupon.id);
  if (dup) { showToast("Ja existe um cupom com esse codigo.", "error"); return; }
  const idx = list.findIndex(x => x.id === coupon.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...coupon }; else list.unshift(coupon);
  _content.coupons = list;
  try { await saveContent(_content); renderCouponsAdmin(); resetCouponForm(); showToast("Cupom salvo.", "success"); }
  catch (err) { console.error(err); showToast("Erro ao salvar cupom.", "error"); }
}

async function handleDeleteCoupon(id) {
  if (!confirm("Excluir este cupom?")) return;
  _content.coupons = (_content.coupons || []).filter(x => x.id !== id);
  try { await saveContent(_content); renderCouponsAdmin(); if (_editingCouponId === id) resetCouponForm(); showToast("Cupom excluido.", "success"); }
  catch (err) { console.error(err); showToast("Erro ao excluir cupom.", "error"); }
}

function normalizeAdminProfileCustomFields(arr) {
  return (Array.isArray(arr) ? arr : []).map((f, idx) => ({
    id: String(f?.id || ('pcf_' + Date.now().toString(36) + '_' + idx)),
    label: String(f?.label || '').trim(),
    placeholder: String(f?.placeholder || ''),
    required: !!f?.required,
    type: (['text','email','tel','number','textarea'].includes(String(f?.type || 'text')) ? String(f.type) : 'text')
  }));
}

function renderProfileCustomFieldsAdmin() {
  const wrap = document.getElementById('profileCustomFieldsAdminList');
  if (!wrap) return;
  const p = (_content && _content.profilePage) ? _content.profilePage : {};
  const fields = normalizeAdminProfileCustomFields(p.customFields || []);
  wrap.dataset.rendered = '1';
  if (!fields.length) {
    wrap.innerHTML = '<p class="admin-muted" style="padding:8px 0;">Nenhum campo personalizado. Clique em "+ Adicionar campo".</p>';
    return;
  }
  wrap.innerHTML = fields.map((f, idx) => `
    <article class="admin-item-card" data-pcf-index="${idx}">
      <div class="admin-form-grid" style="gap:10px;">
        <label class="field"><span>Nome do campo</span><input type="text" data-pcf="label" value="${escapeHtml(f.label)}" placeholder="Ex.: Turma"></label>
        <label class="field"><span>Placeholder</span><input type="text" data-pcf="placeholder" value="${escapeHtml(f.placeholder || '')}" placeholder="Ex.: Digite sua turma"></label>
        <label class="field"><span>Tipo</span>
          <select data-pcf="type">
            <option value="text"${f.type==='text'?' selected':''}>Texto</option>
            <option value="email"${f.type==='email'?' selected':''}>E-mail</option>
            <option value="tel"${f.type==='tel'?' selected':''}>Telefone</option>
            <option value="number"${f.type==='number'?' selected':''}>Número</option>
            <option value="textarea"${f.type==='textarea'?' selected':''}>Texto longo</option>
          </select>
        </label>
        <label class="field"><span>Obrigatório</span>
          <select data-pcf="required">
            <option value="false"${!f.required?' selected':''}>Não</option>
            <option value="true"${f.required?' selected':''}>Sim</option>
          </select>
        </label>
      </div>
      <div class="admin-item-card-actions">
        <button type="button" class="btn-danger btn-sm" data-pcf-remove="${idx}">Remover campo</button>
      </div>
    </article>
  `).join('');

  wrap.querySelectorAll('[data-pcf-remove]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const i = Number(btn.getAttribute('data-pcf-remove'));
      if (!_content) _content = await loadContent();
      _content.profilePage = _content.profilePage || {};
      const arr = normalizeAdminProfileCustomFields(_content.profilePage.customFields || []);
      arr.splice(i, 1);
      _content.profilePage.customFields = arr;
      renderProfileCustomFieldsAdmin();
      scheduleContentSave(300);
    });
  });
}

function collectProfileCustomFieldsAdmin() {
  const wrap = document.getElementById('profileCustomFieldsAdminList');
  if (!wrap || wrap.dataset.rendered !== '1') return null;
  const cards = Array.from(wrap.querySelectorAll('[data-pcf-index]'));
  return cards.map((card, idx) => {
    const g = (k) => card.querySelector(`[data-pcf="${k}"]`);
    return {
      id: ((_content?.profilePage?.customFields || [])[idx]?.id) || ('pcf_' + Date.now().toString(36) + '_' + idx),
      label: (g('label')?.value || '').trim(),
      placeholder: (g('placeholder')?.value || '').trim(),
      type: g('type')?.value || 'text',
      required: (g('required')?.value === 'true')
    };
  }).filter(f => f.label);
}

function normalizeAdminSeriesOptions(list) {
  const arr = Array.isArray(list) ? list : [];
  return arr.map((item, idx) => {
    const label = String(item?.label || item?.name || item || "").trim();
    if (!label) return null;
    const id = String(item?.id || ("serie_" + idx + "_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""))).trim();
    return { id, label };
  }).filter(Boolean);
}
function renderProfileSeriesAdmin() {
  const wrap = document.getElementById("profileSeriesAdminList");
  if (!wrap) return;
  const p = (_content && _content.profilePage) ? _content.profilePage : {};
  const list = normalizeAdminSeriesOptions(p.seriesOptions || []);
  if (!list.length) {
    wrap.innerHTML = '<p class="admin-muted" style="padding:8px 0;">Nenhuma série cadastrada. Clique em "+ Adicionar série".</p>';
    return;
  }
  wrap.innerHTML = list.map((item, idx) => `
    <div class="admin-series-row" data-serie-index="${idx}">
      <input type="text" data-serie-label="${idx}" value="${escapeHtml(item.label)}" placeholder="Ex.: 1º ano A">
      <button type="button" class="btn-icon danger" data-del-serie="${idx}" title="Remover">✕</button>
    </div>
  `).join("");
  wrap.querySelectorAll("[data-del-serie]").forEach(btn => btn.addEventListener("click", () => {
    const idx = Number(btn.getAttribute("data-del-serie"));
    _content.profilePage = _content.profilePage || {};
    const cur = normalizeAdminSeriesOptions(_content.profilePage.seriesOptions || []);
    _content.profilePage.seriesOptions = cur.filter((_, i) => i !== idx);
    renderProfileSeriesAdmin();
    scheduleContentSave(200);
  }));
  wrap.querySelectorAll("[data-serie-label]").forEach(inp => inp.addEventListener("input", () => scheduleContentSave(700)));
}
function collectProfileSeriesAdmin() {
  const wrap = document.getElementById("profileSeriesAdminList");
  if (!wrap) return null;
  const rows = Array.from(wrap.querySelectorAll("[data-serie-index]"));
  return rows.map((row, idx) => {
    const label = row.querySelector("[data-serie-label]")?.value.trim() || "";
    const existing = normalizeAdminSeriesOptions((_content?.profilePage?.seriesOptions) || [])[idx];
    const id = existing?.id || ("serie_" + Date.now().toString(36) + "_" + idx);
    return label ? { id, label } : null;
  }).filter(Boolean);
}

function fillProfilePageForm() {
  const p = (_content && _content.profilePage) ? _content.profilePage : ((window.DEFAULT_SITE_CONTENT && window.DEFAULT_SITE_CONTENT.profilePage) || {});
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
  const setBool = (id, v) => { const el = document.getElementById(id); if (el) el.value = (v ? "true" : "false"); };
  set("profileCfgEyebrow", p.eyebrow || "");
  set("profileCfgTitle", p.title || "");
  set("profileCfgSubtitle", p.subtitle || "");
  set("profileCfgNoteTitle", p.noteTitle || "");
  set("profileCfgNoteText", p.noteText || "");
  set("profileCfgLoginBtn", p.loginButton || "");
  set("profileCfgSaveBtn", p.saveButton || "");
  setBool("profileCfgShowUseCheckoutBtn", p.showUseCheckoutButton !== false);
  setBool("profileCfgShowClearBtn", p.showClearButton !== false);
  setBool("profileCfgShowNote", p.showNote !== false);
  setBool("profileCfgShowContactSection", p.showContactSection !== false);
  setBool("profileCfgShowPurchaseSection", p.showPurchaseSection !== false);
  setBool("profileCfgShowCustom", p.showCustomFields !== false);

  const f = p.fields || {};
  const map = [
    ["name","profileFieldName"],["ra","profileFieldRa"],["digit","profileFieldDigit"],["serie","profileFieldSérie"],
    ["email","profileFieldEmail"],["whatsapp","profileFieldPhone"],["document","profileFieldDocument"],["cep","profileFieldCep"],["address","profileFieldAddress"]
  ];
  map.forEach(([k, prefix]) => {
    const cfg = f[k] || {};
    set(prefix+"Label", cfg.label || "");
    set(prefix+"Placeholder", cfg.placeholder || "");
    const req = document.getElementById(prefix+"Required"); if (req) req.value = cfg.required ? "true" : "false";
    const vis = document.getElementById(prefix+"Visible"); if (vis) vis.value = (cfg.visible === false ? "false" : "true");
  });
  renderProfileSeriesAdmin();
  renderProfileCustomFieldsAdmin();
}

async function saveProfilePageForm() {
  if (!_content) _content = await loadContent();
  const p = _content.profilePage = _content.profilePage || {};
  const get = (id) => document.getElementById(id)?.value ?? "";
  const getBool = (id, def=true) => { const v = document.getElementById(id)?.value; if (v === "true") return true; if (v === "false") return false; return def; };

  p.eyebrow = get("profileCfgEyebrow").trim();
  p.title = get("profileCfgTitle").trim();
  p.subtitle = get("profileCfgSubtitle").trim();
  p.noteTitle = get("profileCfgNoteTitle").trim();
  p.noteText = get("profileCfgNoteText").trim();
  p.loginButton = get("profileCfgLoginBtn").trim() || "Entrar";
  p.saveButton = get("profileCfgSaveBtn").trim() || "Salvar perfil";

  p.showNote = getBool("profileCfgShowNote", true);
  p.showContactSection = getBool("profileCfgShowContactSection", false);
  p.showPurchaseSection = getBool("profileCfgShowPurchaseSection", false);
  p.showCustomFields = getBool("profileCfgShowCustom", false);
  p.showUseCheckoutButton = getBool("profileCfgShowUseCheckoutBtn", true);
  p.showClearButton = getBool("profileCfgShowClearBtn", true);

  // Modo conta/login simples (sem criar/editar como abas separadas no site)
  p.showLoginTab = true;
  p.showRegisterTab = false;
  p.showSummary = false;
  p.showIdentificationSection = true;

  const customFields = collectProfileCustomFieldsAdmin();
  if (customFields) p.customFields = customFields;
  const seriesOptions = collectProfileSeriesAdmin();
  if (seriesOptions) p.seriesOptions = seriesOptions;

  p.fields = p.fields || {};
  const map = [
    ["name","profileFieldName"],["ra","profileFieldRa"],["digit","profileFieldDigit"],["serie","profileFieldSérie"],
    ["email","profileFieldEmail"],["whatsapp","profileFieldPhone"],["document","profileFieldDocument"],["cep","profileFieldCep"],["address","profileFieldAddress"]
  ];
  map.forEach(([k,prefix]) => {
    const cur = p.fields[k] || {};
    const labelEl = document.getElementById(prefix+"Label");
    const phEl = document.getElementById(prefix+"Placeholder");
    const reqEl = document.getElementById(prefix+"Required");
    const visEl = document.getElementById(prefix+"Visible");
    p.fields[k] = {
      ...cur,
      label: labelEl ? get(prefix+"Label").trim() : (cur.label || ""),
      placeholder: phEl ? get(prefix+"Placeholder").trim() : (cur.placeholder || ""),
      required: reqEl ? getBool(prefix+"Required", !!cur.required) : !!cur.required,
      visible: visEl ? getBool(prefix+"Visible", cur.visible !== false) : (cur.visible !== false)
    };
  });

  // Se usuário ocultar RA ou Dígito por engano, mantém visíveis (necessários para login)
  if (p.fields.ra) p.fields.ra.visible = true;
  if (p.fields.digit) p.fields.digit.visible = true;
  if (p.fields.ra && p.fields.ra.required !== true) p.fields.ra.required = true;
  if (p.fields.digit && p.fields.digit.required !== true) p.fields.digit.required = true;

  await saveContent(_content);
  showToast('Configurações do perfil salvas.', 'success');
}
async function resetProfileToBasic() {
  if (!_content) _content = await loadContent();
  const p = _content.profilePage = _content.profilePage || {};
  p.showLoginTab = true;
  p.showRegisterTab = true;
  p.showNote = false;
  p.showSummary = false;
  p.showIdentificationSection = true;
  p.showContactSection = false;
  p.showPurchaseSection = false;
  p.showCustomFields = false;
  p.showUseCheckoutButton = true;
  p.showClearButton = true;
  p.fields = p.fields || {};
  const setF = (k, visible, required) => { p.fields[k] = { ...(p.fields[k] || {}), visible, required }; };
  setF('name', true, true);
  setF('ra', true, true);
  setF('digit', true, true);
  setF('email', false, false);
  setF('whatsapp', false, false);
  setF('document', false, false);
  setF('cep', false, false);
  setF('address', false, false);
  fillProfilePageForm();
  await saveContent(_content);
  showToast('Perfil simplificado para o básico.', 'success');
}

function bindForms() {
  const stf = document.getElementById('storeItemForm'); if (stf) stf.addEventListener('submit', handleStoreItemSubmit);

  document.getElementById('storeItemCancelBtn')?.addEventListener('click', resetStoreItemForm);

  const cf = document.getElementById('couponForm'); if (cf) cf.addEventListener('submit', handleCouponSubmit);
  document.getElementById('couponCancelBtn')?.addEventListener('click', resetCouponForm);
  document.getElementById('saveContentBtn')?.addEventListener('click', saveContentForm);
  document.getElementById('adminSaveAllBtn')?.addEventListener('click', async () => { await saveContentForm(); await saveTabs(); });
  document.getElementById('adminRefreshBtn')?.addEventListener('click', () => renderAll());
  document.getElementById('refreshProfilesBtn')?.addEventListener('click', async () => { try { _buyerProfiles = await loadBuyerProfiles(); renderBuyerProfiles(); showToast('Lista de perfis atualizada.', 'success'); } catch(e){ console.error(e); showToast('Erro ao atualizar perfis.', 'error'); } });
  document.getElementById('profileSearch')?.addEventListener('input', renderBuyerProfiles);
  document.getElementById("saveProfilePageBtn")?.addEventListener("click", saveProfilePageForm);
  document.getElementById("resetProfileSimpleBtn")?.addEventListener("click", resetProfileToBasic);
  document.getElementById("addProfileFieldBtn")?.addEventListener("click", async () => {
    if (!_content) _content = await loadContent();
    _content.profilePage = _content.profilePage || {};
    _content.profilePage.customFields = normalizeAdminProfileCustomFields(_content.profilePage.customFields || []);
    _content.profilePage.customFields.push({ id: "pcf_" + Date.now().toString(36), label: "Novo campo", placeholder: "", type: "text", required: false });
    _content.profilePage.showCustomFields = true;
    renderProfileCustomFieldsAdmin();
    scheduleContentSave(200);
  });
  document.getElementById("addProfileSérieBtn")?.addEventListener("click", async () => {
    if (!_content) _content = await loadContent();
    _content.profilePage = _content.profilePage || {};
    _content.profilePage.seriesOptions = normalizeAdminSeriesOptions(_content.profilePage.seriesOptions || []);
    _content.profilePage.seriesOptions.push({ id: "serie_" + Date.now().toString(36), label: "Nova série" });
    renderProfileSeriesAdmin();
    scheduleContentSave(200);
  });
  const profileSection = document.getElementById("sectionProfile");
  if (profileSection && profileSection.dataset.autosaveBound !== "1") {
    profileSection.dataset.autosaveBound = "1";
    const onProfileChange = () => { if (_suppressAutosave || !_content) return; clearTimeout(profileSection._t); profileSection._t = setTimeout(() => { saveProfilePageForm().catch(console.error); }, 900); };
    profileSection.addEventListener("input", onProfileChange);
    profileSection.addEventListener("change", onProfileChange);
  }

  document.getElementById('addChecklistItemBtn')?.addEventListener('click', () => {
    _content.hero = _content.hero || {}; _content.hero.cardChecklist = Array.isArray(_content.hero.cardChecklist) ? _content.hero.cardChecklist : [];
    _content.hero.cardChecklist.push({ id: uid(), text: '' }); renderChecklistEditor();
    scheduleContentSave(250);
  });
  document.getElementById('addHeroAvatarBtn')?.addEventListener('click', () => {
    _content.hero = _content.hero || {}; _content.hero.cardAvatars = Array.isArray(_content.hero.cardAvatars) ? _content.hero.cardAvatars : [];
    _content.hero.cardAvatars.push({ id: uid(), initial: 'A', color: '#6c5ce7', image: '' });
    renderHeroAvatarsEditor();
    scheduleContentSave(200);
  });
  document.getElementById('addFeatureItemBtn')?.addEventListener('click', () => {
    _content.features = Array.isArray(_content.features) ? _content.features : [];
    _content.features.push({ id: uid(), icon: '✨', title: 'Novo destaque', text: '' }); renderFeaturesEditor();
  });

  document.getElementById('resetHeroCardStyleBtn')?.addEventListener('click', () => {
    _content.hero = _content.hero || {}; _content.hero.card = _content.hero.card || {};
    _content.hero.card.style = { ...(window.CARD_STYLE_DEFAULTS || {}) };
    fillContentForm();
    showToast('Estilo do card restaurado.', 'success');
    scheduleContentSave(200);
  });
  bindImageUpload('storeItemImageFile', 'storeItemImage', 'storeItemImagePreview', { maxDim: 1400, maxBytes: 1800000 });
  bindImageUpload('storeItemBgImageFile', 'storeItemBgImage', 'storeItemBgImagePreview', { maxDim: 1600, maxBytes: 2200000 });
  bindImageUpload('contentLogoFile', 'contentLogoUrl', null, { maxDim: 600, maxBytes: 700000, quality: 0.9 });
  bindImageUpload('contentHeroBgFile', 'contentHeroBg', null, { maxDim: 1800, maxBytes: 2500000 });
  bindContentAutosave();
}
function bindAuth() {
  if (loginForm) loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail')?.value.trim();
    const password = document.getElementById('adminPassword')?.value || '';
    try { if (loginFeedback) { loginFeedback.textContent = 'Entrando...'; loginFeedback.className = 'form-feedback'; } await doLogin(email, password); if (loginFeedback) { loginFeedback.textContent = ''; } showDashboard(); showToast('Login realizado.', 'success'); }
    catch (err) { console.error(err); if (loginFeedback) { loginFeedback.textContent = err.message || 'Falha no login.'; loginFeedback.className = 'form-feedback error'; } }
  });
  if (logoutBtn) logoutBtn.addEventListener('click', async () => { await doLogout(); showLogin(); showToast('Sessao encerrada.', 'success'); });
}

async function init() {
  bindSectionNav(); bindOrdersFilters(); bindForms(); bindTabsEditor(); bindAuth();
  const ok = await isAdmin();
  if (ok) showDashboard(); else showLogin();
  // default section
  showAdminSection(_currentSection || 'sectionOrders');
}
document.addEventListener('DOMContentLoaded', init);
