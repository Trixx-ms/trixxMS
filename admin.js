// ========== Admin panel ==========
const SERVICES_KEY = 'site_demo_services_v1';
const ORDERS_KEY = 'site_demo_orders_v1';
const SETTINGS_KEY = 'site_demo_settings_v1';
const AUTH_KEY = 'site_demo_admin_auth_v1';
const IDB_NAME = 'site_demo_admin_db';
const IDB_STORE = 'assets';
const INTRO_VIDEO_DESKTOP_KEY = 'introVideoDesktopBlob';
const INTRO_VIDEO_MOBILE_KEY = 'introVideoMobileBlob';
const DEFAULT_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

function uid() {
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) { return fallback; }
}
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
async function isAuthed() {
  if (window.Store && window.Store.isReady()) {
    const session = await window.Store.getSession();
    return !!session;
  }
  return localStorage.getItem(AUTH_KEY) === '1';
}
function setAuthed(v) {
  if (v) localStorage.setItem(AUTH_KEY, '1');
  else localStorage.removeItem(AUTH_KEY);
}

const STATUS_LABELS = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};

// ========== Data cache (for Supabase mode) ==========
let _cache = { orders: [], services: [], content: null, settings: null };

async function refreshOrders() {
  if (window.Store) { _cache.orders = await window.Store.getOrders(); return _cache.orders; }
  return getOrdersSync();
}
async function refreshServices() {
  if (window.Store) { _cache.services = await window.Store.getServices(); return _cache.services; }
  return getServicesSync();
}
async function refreshContent() {
  if (window.Store) { _cache.content = normalizeContent(await window.Store.getContent()); return _cache.content; }
  return getSiteContent();
}
async function refreshSettings() {
  if (window.Store) { _cache.settings = await window.Store.getSettings(); return _cache.settings; }
  _cache.settings = await loadSettings();
  return _cache.settings;
}
async function refreshAll() {
  await Promise.all([refreshOrders(), refreshServices(), refreshContent(), refreshSettings()]);
}

function getOrdersSync() { return (window.Store && window.Store.isReady()) ? (_cache.orders || []) : (loadJSON(ORDERS_KEY, []) || []); }
function getServicesSync() { return (window.Store && window.Store.isReady()) ? (_cache.services || []) : (loadJSON(SERVICES_KEY, null) || []); }

async function saveServicesData(services) {
  if (window.Store && window.Store.isReady()) {
    _cache.services = await window.Store.saveServices(services) || services;
    return _cache.services;
  }
  saveJSON(SERVICES_KEY, services);
  return services;
}
async function saveOrdersData(orders) {
  if (!(window.Store && window.Store.isReady())) { saveJSON(ORDERS_KEY, orders); return orders; }
  _cache.orders = orders;
  return orders;
}
async function deleteOrderById(id) {
  if (window.Store && window.Store.isReady()) {
    await window.Store.deleteOrder(id);
    _cache.orders = (_cache.orders || []).filter(o => o.id !== id);
    return;
  }
  const orders = (loadJSON(ORDERS_KEY, []) || []).filter(o => o.id !== id);
  saveJSON(ORDERS_KEY, orders);
}
async function updateOrderById(id, patch) {
  if (window.Store && window.Store.isReady()) {
    const updated = await window.Store.updateOrder(id, patch);
    _cache.orders = (_cache.orders || []).map(o => o.id === id ? { ...o, ...(updated || patch) } : o);
    return updated;
  }
  const orders = loadJSON(ORDERS_KEY, []) || [];
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) return null;
  orders[idx] = { ...orders[idx], ...patch, updatedAt: new Date().toISOString() };
  saveJSON(ORDERS_KEY, orders);
  return orders[idx];
}

// ========== DOM ==========
const loginSection = document.getElementById('loginSection');
const dashboardSection = document.getElementById('dashboardSection');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminLoginFeedback = document.getElementById('adminLoginFeedback');
const logoutBtn = document.getElementById('logoutBtn');
const resetAllBtn = document.getElementById('resetAllBtn');

const ordersTableBody = document.getElementById('ordersTableBody');
const ordersEmpty = document.getElementById('ordersEmpty');
const orderSearch = document.getElementById('orderSearch');
const orderStatusFilter = document.getElementById('orderStatusFilter');

const addTabBtn = document.getElementById('addTabBtn');
const tabsPageList = document.getElementById('tabsPageList');
const tabCanvas = document.getElementById('tabCanvas');
const tabBlockInspector = document.getElementById('tabBlockInspector');
const tabLabelEdit = document.getElementById('tabLabelEdit');
const tabBackgroundEdit = document.getElementById('tabBackgroundEdit');
const saveTabBtn = document.getElementById('saveTabBtn');
const deleteTabBtn = document.getElementById('deleteTabBtn');
const tabFeedbackEl = document.getElementById('tabFeedback');

const servicesTableBody = document.getElementById('servicesTableBody');
const servicesEmpty = document.getElementById('servicesEmpty');
const addServiceBtn = document.getElementById('addServiceBtn');
const resetServicesBtn = document.getElementById('resetServicesBtn');

const statServices = document.getElementById('statServices');
const statTabs = document.getElementById('statTabs');
const statPending = document.getElementById('statPending');
const statDone = document.getElementById('statDone');

// Modals
const orderModal = document.getElementById('orderModal');
const orderModalClose = document.getElementById('orderModalClose');
const orderModalBody = document.getElementById('orderModalBody');

const serviceModal = document.getElementById('serviceModal');
const serviceModalClose = document.getElementById('serviceModalClose');
const serviceCancel = document.getElementById('serviceCancel');
const serviceForm = document.getElementById('serviceForm');
const serviceFeedback = document.getElementById('serviceFeedback');



// ========== Defaults ==========
function defaultServices() {
  return [
    { id: uid(), name: 'Consultoria', description: 'Análise personalizada para entender sua necessidade e indicar a melhor solução.', price: 'A partir de R$ 150', tag: 'Popular', icon: '💡' },
    { id: uid(), name: 'Desenvolvimento', description: 'Criação de soluções sob medida com foco em qualidade e resultado.', price: 'Sob orçamento', tag: 'Sob medida', icon: '🛠️' },
    { id: uid(), name: 'Manutenção e Suporte', description: 'Acompanhamento contínuo, ajustes e suporte para manter tudo funcionando bem.', price: 'Planos mensais', tag: 'Suporte', icon: '🔧' }
  ];
}

// ========== Auth ==========
async function showDashboard() {
  loginSection.style.display = 'none';
  dashboardSection.style.display = 'block';
  logoutBtn.style.display = 'inline-flex';
  try { await refreshAll(); } catch (e) { console.error(e); }
  renderAll();
  applySiteContentForm();
  applyIntroForm().catch(() => {});
  showAdminSection('sectionOrders');
}
function showLogin() {
  dashboardSection.style.display = 'none';
  loginSection.style.display = 'flex';
  logoutBtn.style.display = 'none';
}

adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = document.getElementById('adminUser').value.trim();
  const pass = document.getElementById('adminPass').value;
  if (window.Store) {
    const res = await window.Store.signIn(user, pass);
    if (res.ok) {
      adminLoginFeedback.textContent = '';
      adminLoginFeedback.className = 'form-feedback';
      await showDashboard();
    } else {
      adminLoginFeedback.textContent = res.error || 'Usuário ou senha incorretos.';
      adminLoginFeedback.className = 'form-feedback error';
    }
    return;
  }
  if (user === 'admin' && pass === '031211') {
    setAuthed(true);
    adminLoginFeedback.textContent = '';
    adminLoginFeedback.className = 'form-feedback';
    await showDashboard();
  } else {
    adminLoginFeedback.textContent = 'Usuário ou senha incorretos.';
    adminLoginFeedback.className = 'form-feedback error';
  }
});

logoutBtn.addEventListener('click', async () => {
  if (window.Store) await window.Store.signOut();
  setAuthed(false);
  showLogin();
});

// ========== Render ==========
function renderAll() {
  renderStats();
  renderOrders();
  renderTabs();
  renderServices();
  renderStoreItems();
  renderBlocks();
  renderAdminReviews();
}

function renderStats() {
  const services = getServicesSync();
  const content = getSiteContent();
  const customTabs = Array.isArray(content.customTabs) ? content.customTabs : [];
  const orders = getOrdersSync();

  statServices.textContent = String(services.length);
  statTabs.textContent = String(customTabs.length);
  statPending.textContent = String(orders.filter(o => o.status === 'pendente').length);
  statDone.textContent = String(orders.filter(o => o.status === 'concluido').length);
}

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return '-'; }
}

function getOrderColumns() {
  const c = getSiteContent();
  const list = Array.isArray(c.adminOrderColumns) ? c.adminOrderColumns : [];
  const valid = list.filter(col => col.key);
  if (valid.length) return valid;
  return [
    { key: 'id', label: 'Pedido' },
    { key: 'name', label: 'Cliente' },
    { key: 'service', label: 'Serviço' },
    { key: 'createdAt', label: 'Data' },
    { key: 'status', label: 'Status' }
  ];
}

function renderOrders() {
  let orders = getOrdersSync();
  const q = (orderSearch?.value || '').trim().toLowerCase();
  const status = orderStatusFilter?.value || '';
  if (q) {
    orders = orders.filter(o => Object.values(o).some(v => String(v || '').toLowerCase().includes(q)));
  }
  if (status) orders = orders.filter(o => o.status === status);

  const cols = getOrderColumns();
  const head = document.getElementById('ordersTableHead');
  if (head) {
    head.innerHTML = '<tr>' +
      cols.map(col => `<th>${escapeHtml(col.label || col.key)}</th>`).join('') +
      '<th>Ações</th></tr>';
  }

  ordersEmpty.style.display = orders.length ? 'none' : 'block';

  ordersTableBody.innerHTML = orders.map(o => {
    const cells = cols.map(col => {
      if (col.key === 'status') {
        return `<td><span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(STATUS_LABELS[o.status] || o.status)}</span></td>`;
      }
      if (col.key === 'createdAt') return `<td class="cell-sub">${escapeHtml(formatDate(o.createdAt))}</td>`;
      return `<td class="cell-sub"><span class="cell-title">${escapeHtml(o[col.key] ?? '-')}</span></td>`;
    }).join('');
    return `
      <tr>
        ${cells}
        <td>
          <div class="table-actions">
            <button class="btn btn-ghost btn-sm" data-order-action="edit" data-id="${escapeHtml(o.id)}">Editar</button>
            <button class="btn btn-success btn-sm" data-order-action="quick-done" data-id="${escapeHtml(o.id)}">Concluir</button>
            <button class="btn btn-danger btn-sm" data-order-action="delete" data-id="${escapeHtml(o.id)}">Excluir</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderTabs() {
  const content = getSiteContent();
  const tabs = Array.isArray(content.customTabs) ? content.customTabs : [];
  if (!tabsPageList) return;
  if (!tabs.find(t => t.id === activeTabId)) activeTabId = tabs[0]?.id || null;

  if (!tabs.length) {
    activeTabId = null;
    tabsPageList.innerHTML = '<p class="tabs-page-hint" style="padding:10px 0;">Nenhuma aba personalizada ainda. Clique em "+ Nova aba".</p>';
    if (tabLabelEdit) tabLabelEdit.value = '';
    if (tabBackgroundEdit) tabBackgroundEdit.value = '';
    currentTabBlocks = [];
    selectedTabBlockIndex = -1;
    renderTabCanvas();
    return;
  }

  tabsPageList.innerHTML = tabs.map(t => `
    <button type="button" class="tabs-page-item ${t.id === activeTabId ? 'active' : ''}" data-tab-select="${escapeHtml(t.id)}">
      <span class="tabs-page-name">${escapeHtml(t.label || 'Sem nome')}</span>
      <span class="tabs-page-meta">${(Array.isArray(t.blocks) ? t.blocks.length : 0)} blocos</span>
    </button>`).join('');

  const active = tabs.find(t => t.id === activeTabId) || tabs[0];
  if (active) openTabEditor(active.id, { silent: true });
}

function renderServices() {
  const services = getServicesSync();
  servicesEmpty.style.display = services.length ? 'none' : 'block';

  servicesTableBody.innerHTML = services.map(s => `
    <tr>
      <td>
        <p class="cell-title">${escapeHtml(s.icon || '✦')} ${escapeHtml(s.name)}</p>
        <p class="cell-sub cell-limit">${escapeHtml(s.description || '')}</p>
      </td>
      <td>${escapeHtml(s.price || '-')}</td>
      <td>${s.tag ? `<span class="status-badge" style="background:rgba(255,255,255,0.04);color:#bfdbfe;">${escapeHtml(s.tag)}</span>` : '-'}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-sm" data-service-action="edit" data-id="${escapeHtml(s.id)}">Editar</button>
          <button class="btn btn-danger btn-sm" data-service-action="delete" data-id="${escapeHtml(s.id)}">Excluir</button>
        </div>
      </td>
    </tr>
  `).join('');
}

if (orderSearch) orderSearch.addEventListener('input', renderOrders);
if (orderStatusFilter) orderStatusFilter.addEventListener('change', renderOrders);

// ========== Orders actions ==========
async function setOrderStatus(id, status) {
  if (window.Store && window.Store.isReady()) {
    await updateOrderById(id, { status });
    await refreshOrders();
  } else {
    const orders = getOrdersSync();
    const idx = orders.findIndex(o => o.id === id);
    if (idx === -1) return;
    orders[idx].status = status;
    orders[idx].updatedAt = new Date().toISOString();
    await saveOrdersData(orders);
  }
  renderAll();
  if (orderModal.classList.contains('open')) openOrderModal(id);
}

ordersTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-order-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.orderAction;
  const orders = getOrdersSync();
  const order = orders.find(o => o.id === id);
  if (!order) return;

  if (action === 'edit' || action === 'view') {
    openOrderModal(id);
  } else if (action === 'quick-done') {
    setOrderStatus(id, 'concluido');
  } else if (action === 'delete') {
    if (!confirm(`Excluir o pedido ${order.id}?`)) return;
    await deleteOrderById(id);
    renderAll();
  }
});

function orderFieldControl(f, value) {
  const id = 'oe_' + f.key;
  const v = value ?? '';
  if (f.type === 'service') {
    const services = getServicesSync();
    return `<select id="${id}" data-oe-key="${escapeHtml(f.key)}">
      <option value="">—</option>
      ${services.map(s => `<option value="${escapeHtml(s.name)}" ${String(v) === s.name ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
      ${v && !services.some(s => s.name === v) ? `<option value="${escapeHtml(v)}" selected>${escapeHtml(v)}</option>` : ''}
    </select>`;
  }
  if (f.type === 'textarea') {
    return `<textarea id="${id}" data-oe-key="${escapeHtml(f.key)}" rows="3">${escapeHtml(v)}</textarea>`;
  }
  const type = ['tel', 'email', 'number', 'date'].includes(f.type) ? f.type : 'text';
  return `<input type="${type}" id="${id}" data-oe-key="${escapeHtml(f.key)}" value="${escapeHtml(v)}">`;
}

function openOrderModal(id) {
  const orders = getOrdersSync();
  const o = orders.find(x => x.id === id);
  if (!o) return;

  const c = getSiteContent();
  const allFields = Array.isArray(c.requestFields) ? c.requestFields.filter(f => f.key) : [];
  const configured = allFields.filter(f => f.enabled !== false);
  const configuredKeys = new Set(configured.map(f => f.key));
  const extras = Object.keys(o)
    .filter(k => !['id', 'status', 'createdAt', 'updatedAt'].includes(k) && !configuredKeys.has(k))
    .map(k => ({ key: k, label: allFields.find(f => f.key === k)?.label || k, type: 'text' }));
  const fields = configured.length ? configured.concat(extras) : [
    { key: 'name', label: 'Nome' }, { key: 'phone', label: 'Telefone' },
    { key: 'email', label: 'E-mail' }, { key: 'service', label: 'Serviço' },
    { key: 'details', label: 'Descrição', type: 'textarea' }
  ];

  orderModalBody.innerHTML = `
    <div class="detail-grid" style="margin-bottom:18px;">
      <p class="detail-label">Pedido</p><p class="detail-value">${escapeHtml(o.id)}</p>
      <p class="detail-label">Enviado em</p><p class="detail-value">${escapeHtml(formatDate(o.createdAt))}</p>
    </div>
    <form id="orderEditForm" class="admin-form" novalidate>
      <input type="hidden" id="oeId" value="${escapeHtml(o.id)}">
      <div class="editor-grid">
        ${fields.map(f => `
          <label class="field"><span>${escapeHtml(f.label || f.key)}${f.required ? ' *' : ''}</span>${orderFieldControl(f, o[f.key])}</label>
        `).join('')}
        <label class="field">
          <span>Status</span>
          <select id="oeStatus">
            ${Object.entries(STATUS_LABELS).map(([v, l]) => `<option value="${v}" ${o.status === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
      </div>
      <p class="form-feedback" id="oeFeedback" aria-live="polite"></p>
      <div class="form-actions">
        <button type="button" class="btn btn-danger btn-sm" data-order-delete="${escapeHtml(o.id)}">Excluir pedido</button>
        <button type="button" class="btn btn-ghost btn-sm" id="oeCancel">Cancelar</button>
        <button type="submit" class="btn btn-primary btn-sm">Salvar alterações</button>
      </div>
    </form>
  `;

  document.getElementById('oeCancel').addEventListener('click', () => closeModal(orderModal));
  orderModalBody.querySelector('[data-order-delete]').addEventListener('click', async (e) => {
    const id = e.currentTarget.dataset.orderDelete;
    if (!confirm(`Excluir o pedido ${id}?`)) return;
    await deleteOrderById(id);
    closeModal(orderModal);
    renderAll();
  });

  document.getElementById('orderEditForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const orderId = document.getElementById('oeId').value;
    const orders = getOrdersSync();
    const idx = orders.findIndex(x => x.id === orderId);
    if (idx === -1) return;

    const missing = fields.filter(f => f.required && !orderModalBody.querySelector(`[data-oe-key="${CSS.escape(f.key)}"]`)?.value.trim());
    if (missing.length) {
      const fb = document.getElementById('oeFeedback');
      fb.textContent = 'Preencha: ' + missing.map(f => f.label || f.key).join(', ') + '.';
      fb.className = 'form-feedback error';
      return;
    }

    const patch = {};
    orderModalBody.querySelectorAll('[data-oe-key]').forEach(el => { patch[el.dataset.oeKey] = el.value.trim(); });
    patch.status = document.getElementById('oeStatus').value;
    patch.updatedAt = new Date().toISOString();

    if (window.Store && window.Store.isReady()) {
      await updateOrderById(orderId, patch);
      await refreshOrders();
    } else {
      Object.assign(orders[idx], patch);
      await saveOrdersData(orders);
    }
    renderAll();
    openOrderModal(orderId);
    const fb = document.getElementById('oeFeedback');
    fb.textContent = 'Alterações salvas.';
    fb.className = 'form-feedback success';
  });

  openModal(orderModal);
}

// ========== Editor visual de abas (estilo Google Sites) ==========
let currentTabBlocks = [];
let activeTabId = null;
let selectedTabBlockIndex = -1;

function normalizeTabBlocksForEditor(tab) {
  if (Array.isArray(tab?.blocks) && tab.blocks.length) return tab.blocks.map(b => ({ ...b }));
  const text = String(tab?.content || '').trim();
  return text ? [{ type: 'text', value: text }] : [];
}

function tabBlockLabel(type) {
  return ({ text: 'Texto', heading: 'Título', image: 'Foto', video: 'Vídeo', button: 'Botão', gallery: 'Galeria', reviews: 'Avaliações', products: 'Loja (removida)', store: 'Itens à venda' })[type] || type;
}

function setTabFeedback(message, kind) {
  if (!tabFeedbackEl) return;
  tabFeedbackEl.textContent = message || '';
  tabFeedbackEl.className = 'form-feedback' + (kind ? ' ' + kind : '');
}

function getActiveTab() {
  const content = getSiteContent();
  const tabs = Array.isArray(content.customTabs) ? content.customTabs : [];
  return tabs.find(t => t.id === activeTabId) || null;
}

function normalizeBlocksForSave(blocks) {
  return blocks.map(b => {
    const out = { type: b.type || 'text' };
    if (out.type === 'text' || out.type === 'heading') out.value = String(b.value || '').trim();
    if (out.type === 'image') { out.url = String(b.url || '').trim(); out.caption = String(b.caption || '').trim(); }
    if (out.type === 'video') out.url = String(b.url || '').trim();
    if (out.type === 'button') { out.label = String(b.label || '').trim(); out.url = String(b.url || '').trim(); }
    if (out.type === 'gallery') {
      out.urls = Array.isArray(b.urls) ? b.urls : String(b.urls || '').split('\n').map(s => s.trim()).filter(Boolean);
    }
    if (out.type === 'reviews') out.title = String(b.title || '').trim();
    if (out.type === 'store') { out.title = String(b.title || '').trim(); out.category = String(b.category || '').trim(); out.showPrice = b.showPrice !== false; }
    if (out.type === 'products') out.title = String(b.title || '').trim();
    return out;
  }).filter(b => {
    if (b.type === 'text' || b.type === 'heading') return !!b.value;
    if (b.type === 'image' || b.type === 'video') return !!b.url;
    if (b.type === 'button') return !!b.label || !!b.url;
    if (b.type === 'gallery') return Array.isArray(b.urls) && b.urls.length;
    if (b.type === 'reviews') return true;
    if (b.type === 'store') return true;
    if (b.type === 'products') return true;
    return false;
  });
}

function saveActiveTab({ silent = false } = {}) {
  if (!activeTabId) return false;
  const c = getSiteContent();
  if (!Array.isArray(c.customTabs)) c.customTabs = [];
  const idx = c.customTabs.findIndex(t => t.id === activeTabId);
  if (idx === -1) return false;
  const label = String(tabLabelEdit?.value || '').trim();
  if (!label) {
    setTabFeedback('Dê um nome para a aba.', 'error');
    tabLabelEdit?.focus();
    return false;
  }
  const payload = {
    ...c.customTabs[idx],
    label,
    content: '',
    backgroundImage: String(tabBackgroundEdit?.value || '').trim(),
    blocks: normalizeBlocksForSave(currentTabBlocks)
  };
  c.customTabs[idx] = payload;
  setSiteContent(c);
  // refresh local blocks with normalized shape
  currentTabBlocks = normalizeTabBlocksForEditor(payload);
  if (selectedTabBlockIndex >= currentTabBlocks.length) selectedTabBlockIndex = currentTabBlocks.length - 1;
  renderTabs();
  applySiteContentForm();
  if (!silent) setTabFeedback('Aba salva. Atualize a página do site para ver.', 'success');
  return true;
}

function renderTabCanvas() {
  if (!tabCanvas) return;
  if (!activeTabId) {
    tabCanvas.innerHTML = '<p class="tab-canvas-hint">Selecione uma aba à esquerda ou clique em "+ Nova aba".</p>';
    if (tabBlockInspector) tabBlockInspector.innerHTML = '<p class="tabs-pane-hint">Clique em um bloco na prévia para ajustá-lo.</p>';
    return;
  }
  if (!currentTabBlocks.length) {
    tabCanvas.innerHTML = '<div class="tab-canvas-empty"><p><strong>P�gina em branco</strong></p><p>Clique em um item de "Inserir" acima para adicionar t�tulo, texto, imagem, v�deo e mais.</p><div class="canvas-quick"><button type="button" class="btn btn-ghost btn-sm" data-quick-add="heading">+ T�tulo</button><button type="button" class="btn btn-ghost btn-sm" data-quick-add="text">+ Texto</button><button type="button" class="btn btn-ghost btn-sm" data-quick-add="image">+ Imagem</button></div></div>';
    renderTabInspector();
    return;
  }

  tabCanvas.innerHTML = currentTabBlocks.map((block, idx) => {
    const type = block.type || 'text';
    const selected = idx === selectedTabBlockIndex ? ' selected' : '';
    let inner = '';
    if (type === 'heading') {
      inner = `<h3 class="pv-heading" contenteditable="true" data-inline-edit="${idx}" data-inline-field="value" data-placeholder="Digite o título...">${escapeHtml(block.value || "")}</h3>`;
    } else if (type === 'text') {
      const text = escapeHtml(block.value || '').replace(/\\n/g, '<br>');
      const muted = block.value ? '' : ' muted';
      inner = `<div class="pv-text${muted}" contenteditable="true" data-inline-edit="${idx}" data-inline-field="value" data-placeholder="Clique aqui e escreva o texto...">${text}</div>`;
    } else if (type === 'image') {
      if (block.url) inner = '<figure class="pv-media"><img src="' + escapeHtml(block.url) + '" alt="' + escapeHtml(block.caption || "") + '">' + (block.caption ? '<figcaption>' + escapeHtml(block.caption) + '</figcaption>' : '') + '</figure>';
      else inner = '<div class="pv-placeholder">🖼️ Adicione uma foto no painel ao lado</div>';
    } else if (type === 'gallery') {
    } else if (type === 'gallery') {
      const urls = Array.isArray(block.urls) ? block.urls : String(block.urls || '').split('\n').map(s=>s.trim()).filter(Boolean);
      inner = urls.length
        ? `<div class="pv-gallery">${urls.map(u => `<img src="${escapeHtml(u)}" alt="">`).join('')}</div>`
        : `<div class="pv-placeholder">🖼️ Adicione URLs de imagens no painel ao lado</div>`;
    } else if (type === 'video') {
      if (block.url) {
        const url = String(block.url);
        const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
        if (yt) inner = `<div class="pv-video"><iframe src="https://www.youtube.com/embed/${yt[1]}" title="Vídeo" loading="lazy" allowfullscreen></iframe></div>`;
        else inner = `<div class="pv-video"><video src="${escapeHtml(url)}" controls></video></div>`;
      } else inner = `<div class="pv-placeholder">🎬 Adicione um vídeo no painel ao lado</div>`;
    } else if (type === 'button') {
      inner = `<div class="pv-button-wrap"><span class="pv-button">${escapeHtml(block.label || 'Botão')}</span></div>`;
    } else if (type === 'reviews') {
      inner = `<div class="pv-reviews"><strong>${escapeHtml(block.title || 'Avaliações')}</strong><p class="muted">As avaliações aparecem aqui no site.</p></div>`;
    } else if (type === 'store') {
      inner = `<div class="pv-reviews"><strong>${escapeHtml(block.title || 'Itens à venda')}</strong><p class="muted">Os itens cadastrados em "Itens à venda" (desta aba) aparecem aqui no site, com botão de compra.</p></div>`;
      inner = `<div class="pv-placeholder">Este bloco de loja foi removido. Você pode excluí-lo.</div>`;
    } else {
      inner = `<div class="pv-placeholder">Bloco: ${escapeHtml(type)}</div>`;
    }
    return `
      <div class="canvas-block${selected}" data-canvas-idx="${idx}">
        <div class="canvas-block-bar">
          <span class="canvas-block-type">${tabBlockLabel(type)}</span>
          <div class="canvas-block-actions">
            <button type="button" class="btn-icon" data-canvas-move="up" data-idx="${idx}" title="Mover para cima">↑</button>
            <button type="button" class="btn-icon" data-canvas-move="down" data-idx="${idx}" title="Mover para baixo">↓</button>
            <button type="button" class="btn-icon danger" data-canvas-remove="${idx}" title="Remover">✕</button>
          </div>
        </div>
        <div class="canvas-block-body" data-canvas-select="${idx}">${inner}</div>
      </div>`;
  }).join('');

  renderTabInspector();
}

function renderTabInspector() {
  if (!tabBlockInspector) return;
  const block = currentTabBlocks[selectedTabBlockIndex];
  if (!block) {
    tabBlockInspector.innerHTML = '<p class="tabs-pane-hint">Clique em um bloco na prévia para ajustá-lo.</p>';
    return;
  }
  const type = block.type || 'text';
  let fields = '';
  if (type === 'text') {
    fields = `<label class="field"><span>Texto</span><textarea data-tb="${selectedTabBlockIndex}" data-tbf="value" rows="8" placeholder="Escreva o texto...">${escapeHtml(block.value || '')}</textarea></label>`;
  } else if (type === 'heading') {
    fields = `<label class="field"><span>Título</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="value" value="${escapeHtml(block.value || '')}" placeholder="Título da seção"></label>`;
  } else if (type === 'image') {
    fields = `
      <label class="field"><span>URL da imagem</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>
      <label class="field"><span>Legenda (opcional)</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="caption" value="${escapeHtml(block.caption || '')}" placeholder="Descrição da foto"></label>
      <label class="field"><span>Ou enviar foto</span><input type="file" accept="image/*" data-tb-file="${selectedTabBlockIndex}"></label>`;
  } else if (type === 'gallery') {
    const val = Array.isArray(block.urls) ? block.urls.join('\n') : (block.urls || '');
    fields = `<label class="field"><span>URLs das imagens (uma por linha)</span><textarea data-tb="${selectedTabBlockIndex}" data-tbf="urls" rows="8" placeholder="https://foto1.jpg\nhttps://foto2.jpg">${escapeHtml(val)}</textarea></label>`;
  } else if (type === 'video') {
    fields = `
      <label class="field"><span>URL do vídeo (mp4 ou YouTube/Vimeo)</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>
      <label class="field"><span>Ou enviar vídeo (pequeno)</span><input type="file" accept="video/*" data-tb-vfile="${selectedTabBlockIndex}"></label>`;
  } else if (type === 'button') {
    fields = `
      <label class="field"><span>Texto do botão</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="label" value="${escapeHtml(block.label || '')}" placeholder="Ex: Fale conosco"></label>
      <label class="field"><span>Link</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>`;
  } else if (type === 'reviews') {
    fields = `
      <label class="field"><span>Título (opcional)</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="title" value="${escapeHtml(block.title || '')}" placeholder="Ex: Avaliações dos clientes"></label>
      <p class="form-note">As avaliações exibidas vêm da seção "Avaliações" do painel.</p>`;
  } else if (type === 'store') {
    fields = `
      <label class="field"><span>Título (opcional)</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="title" value="${escapeHtml(block.title || '')}" placeholder="Ex: Itens à venda"></label>
      <label class="field"><span>Filtrar por categoria (opcional)</span><input type="text" data-tb="${selectedTabBlockIndex}" data-tbf="category" value="${escapeHtml(block.category || '')}" placeholder="Ex: Roupas"></label>
      <p class="form-note">Os itens vêm da seção <strong>Itens à venda</strong> do painel. Marque a aba do item para ele aparecer só nesta aba.</p>`;
  } else if (type === 'products') {
    fields = `<p class="form-note">Este bloco de loja foi removido. Você pode excluí-lo.</p>`;
  } else {
    fields = `<p class="form-note">Tipo de bloco: ${escapeHtml(type)}</p>`;
  }

  tabBlockInspector.innerHTML = `
    <div class="inspector-head">
      <span class="canvas-block-type">${tabBlockLabel(type)}</span>
    </div>
    ${fields}
    <div class="inspector-actions">
      <button type="button" class="btn btn-danger btn-sm" data-canvas-remove="${selectedTabBlockIndex}">Remover bloco</button>
    </div>`;
}

function openTabEditor(tabId, opts = {}) {
  const content = getSiteContent();
  const tabs = Array.isArray(content.customTabs) ? content.customTabs : [];
  const tab = tabs.find(t => t.id === tabId);
  if (!tab) return;
  activeTabId = tab.id;
  selectedTabBlockIndex = -1;
  currentTabBlocks = normalizeTabBlocksForEditor(tab);
  if (tabLabelEdit) tabLabelEdit.value = tab.label || '';
  if (tabBackgroundEdit) tabBackgroundEdit.value = tab.backgroundImage || '';
  if (!opts.silent) setTabFeedback('', '');
  // update active state in list
  if (tabsPageList) {
    tabsPageList.querySelectorAll('[data-tab-select]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tabSelect === activeTabId);
    });
  }
  renderTabCanvas();
}

function collectTabBlocksFromDom() {
  document.querySelectorAll('[data-tb][data-tbf]').forEach(el => {
    const idx = Number(el.dataset.tb);
    const key = el.dataset.tbf;
    if (!currentTabBlocks[idx]) return;
    currentTabBlocks[idx][key] = el.value;
  });
}

function addBlockToCurrentTab(type) {
  if (!activeTabId) { setTabFeedback('Crie ou selecione uma aba primeiro.', 'error'); return; }
  collectTabBlocksFromDom();
  const block = { type };
  if (type === 'text' || type === 'heading') block.value = '';
  if (type === 'image') { block.url = ''; block.caption = ''; }
  if (type === 'video') block.url = '';
  if (type === 'button') { block.label = ''; block.url = ''; }
  if (type === 'gallery') block.urls = '';
  if (type === 'reviews') block.title = '';
  if (type === 'store') { block.title = ''; block.category = ''; block.showPrice = true; }
  currentTabBlocks.push(block);
  selectedTabBlockIndex = currentTabBlocks.length - 1;
  renderTabCanvas();
}

// events
if (tabsPageList) tabsPageList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab-select]');
  if (!btn) return;
  openTabEditor(btn.dataset.tabSelect);
});

if (addTabBtn) addTabBtn.addEventListener('click', () => {
  const c = getSiteContent();
  if (!Array.isArray(c.customTabs)) c.customTabs = [];
  const tab = { id: 'custom_' + uid().slice(4), label: 'Nova página', content: '', blocks: [], backgroundImage: '' };
  c.customTabs.push(tab);
  setSiteContent(c);
  activeTabId = tab.id;
  renderTabs();
  openTabEditor(tab.id);
  setTabFeedback('Página criada. Dê um nome e adicione blocos.', 'success');
  tabLabelEdit?.focus();
});

if (saveTabBtn) saveTabBtn.addEventListener('click', () => saveActiveTab());
if (deleteTabBtn) deleteTabBtn.addEventListener('click', () => {
  if (!activeTabId) return;
  const c = getSiteContent();
  const tabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  const tab = tabs.find(t => t.id === activeTabId);
  if (!tab) return;
  if (!confirm(`Excluir a aba "${tab.label}"?`)) return;
  c.customTabs = tabs.filter(t => t.id !== activeTabId);
  setSiteContent(c);
  activeTabId = c.customTabs[0]?.id || null;
  currentTabBlocks = [];
  selectedTabBlockIndex = -1;
  renderTabs();
  if (activeTabId) openTabEditor(activeTabId); else renderTabCanvas();
  applySiteContentForm();
  setTabFeedback('Aba excluída.', 'success');
});

document.querySelectorAll('[data-add-tab-block]').forEach(btn => {
  btn.addEventListener('click', () => addBlockToCurrentTab(btn.dataset.addTabBlock));
});

if (tabCanvas) tabCanvas.addEventListener('click', (e) => {
  const quick = e.target.closest('[data-quick-add]');
  if (quick) { addBlockToCurrentTab(quick.dataset.quickAdd); return; }
  const move = e.target.closest('[data-canvas-move]');
  const remove = e.target.closest('[data-canvas-remove]');
  const select = e.target.closest('[data-canvas-select]');
  if (move) {
    e.stopPropagation();
    collectTabBlocksFromDom();
    const idx = Number(move.dataset.idx);
    const target = move.dataset.canvasMove === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= currentTabBlocks.length) return;
    [currentTabBlocks[idx], currentTabBlocks[target]] = [currentTabBlocks[target], currentTabBlocks[idx]];
    selectedTabBlockIndex = target;
    renderTabCanvas();
    return;
  }
  if (remove) {
    e.stopPropagation();
    collectTabBlocksFromDom();
    const idx = Number(remove.dataset.canvasRemove);
    currentTabBlocks.splice(idx, 1);
    if (selectedTabBlockIndex >= currentTabBlocks.length) selectedTabBlockIndex = currentTabBlocks.length - 1;
    renderTabCanvas();
    return;
  }
  if (select) {
    const idx = Number(select.dataset.canvasSelect);
    const was = selectedTabBlockIndex;
    collectTabBlocksFromDom();
    selectedTabBlockIndex = idx;
    if (was !== idx) {
      renderTabCanvas();
      const inline = tabCanvas.querySelector(`[data-canvas-idx="${idx}"] [data-inline-edit]`);
      if (inline) { try { inline.focus(); } catch (e) {} }
    } else {
      const inline = e.target.closest('[data-inline-edit]');
      if (!inline) {
        const first = tabCanvas.querySelector(`[data-canvas-idx="${idx}"] [data-inline-edit]`);
        if (first) { try { first.focus(); } catch (e) {} }
      }
    }
  }
});

// Edição direta no texto/título (estilo Google Sites)
if (tabCanvas) tabCanvas.addEventListener('input', (e) => {
  const el = e.target.closest('[data-inline-edit]');
  if (!el) return;
  const idx = Number(el.dataset.inlineEdit);
  const key = el.dataset.inlineField || 'value';
  if (!currentTabBlocks[idx]) return;
  currentTabBlocks[idx][key] = el.innerText.replace(/\n{3,}/g, '\n\n').trimEnd();
  el.classList.toggle('muted', !currentTabBlocks[idx][key]);
  const insp = tabBlockInspector ? tabBlockInspector.querySelector('[data-tb="' + idx + '"][data-tbf="' + key + '"]') : null;
  if (insp && insp.value !== currentTabBlocks[idx][key]) insp.value = currentTabBlocks[idx][key];
});

if (tabBlockInspector) {
  tabBlockInspector.addEventListener('input', (e) => {
    const el = e.target.closest('[data-tb][data-tbf]');
    if (!el) return;
    const idx = Number(el.dataset.tb);
    const key = el.dataset.tbf;
    if (currentTabBlocks[idx]) { currentTabBlocks[idx][key] = el.value; renderTabCanvasPreviewOnly(); }
  });
  tabBlockInspector.addEventListener('change', (e) => {
    const imgInput = e.target.closest('[data-tb-file]');
    const vidInput = e.target.closest('[data-tb-vfile]');
    const field = e.target.closest('[data-tb][data-tbf]');
    if (field) {
      const idx = Number(field.dataset.tb);
      const key = field.dataset.tbf;
      if (currentTabBlocks[idx]) { currentTabBlocks[idx][key] = field.value; renderTabCanvas(); }
    }
    if (imgInput) {
      const idx = Number(imgInput.dataset.tbFile);
      const file = imgInput.files?.[0];
      if (!file || !currentTabBlocks[idx]) return;
      const reader = new FileReader();
      reader.onload = () => { currentTabBlocks[idx].url = String(reader.result || ''); renderTabCanvas(); };
      reader.readAsDataURL(file);
    }
    if (vidInput) {
      const idx = Number(vidInput.dataset.tbVfile);
      const file = vidInput.files?.[0];
      if (!file || !currentTabBlocks[idx]) return;
      if (file.size > 2.5 * 1024 * 1024) {
        setTabFeedback('Vídeo muito grande para salvar no navegador. Use uma URL (YouTube/MP4).', 'error');
        vidInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => { currentTabBlocks[idx].url = String(reader.result || ''); renderTabCanvas(); };
      reader.readAsDataURL(file);
    }
  });
  tabBlockInspector.addEventListener('click', (e) => {
    const remove = e.target.closest('[data-canvas-remove]');
    if (!remove) return;
    collectTabBlocksFromDom();
    const idx = Number(remove.dataset.canvasRemove);
    currentTabBlocks.splice(idx, 1);
    if (selectedTabBlockIndex >= currentTabBlocks.length) selectedTabBlockIndex = currentTabBlocks.length - 1;
    renderTabCanvas();
  });
}

function renderTabCanvasPreviewOnly() {
  // Re-render the canvas but keep focus in inspector inputs by only updating previews
  // Simpler: re-render canvas only, not inspector.
  if (!tabCanvas) return;
  // preserve inspector focus: skip full rerender, just update selected block preview
  const sel = tabCanvas.querySelector(`[data-canvas-idx="${selectedTabBlockIndex}"] .canvas-block-body`);
  const block = currentTabBlocks[selectedTabBlockIndex];
  if (!sel || !block) return;
  const type = block.type || 'text';
  let inner = "";
  if (type === 'heading') inner = `<h3 class="pv-heading" contenteditable="true" data-inline-edit="${selectedTabBlockIndex}" data-inline-field="value" data-placeholder="Digite o título...">${escapeHtml(block.value || '')}</h3>`;
  else if (type === 'text') { const text = escapeHtml(block.value || '').replace(/\n/g, '<br>'); inner = `<div class="pv-text${block.value ? '' : ' muted'}" contenteditable="true" data-inline-edit="${selectedTabBlockIndex}" data-inline-field="value" data-placeholder="Clique aqui e escreva o texto...">${text}</div>`; }
  else if (type === 'image') { if (block.url) inner = `<figure class="pv-media"><img src="${escapeHtml(block.url)}" alt="${escapeHtml(block.caption || '')}">${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}</figure>`; else inner = `<div class="pv-placeholder">📷 Adicione uma foto no painel ao lado</div>`; }
  else if (type === 'gallery') { const urls = Array.isArray(block.urls) ? block.urls : String(block.urls || '').split('\n').map(s=>s.trim()).filter(Boolean); inner = urls.length ? `<div class="pv-gallery">${urls.map(u => `<img src="${escapeHtml(u)}" alt="">`).join('')}</div>` : `<div class="pv-placeholder">🖼️ Adicione URLs de imagens no painel ao lado</div>`; }
  else if (type === 'video') { if (block.url) { const url = String(block.url); const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/); if (yt) inner = `<div class="pv-video"><iframe src="https://www.youtube.com/embed/${yt[1]}" title="Vídeo" loading="lazy" allowfullscreen></iframe></div>`; else inner = `<div class="pv-video"><video src="${escapeHtml(url)}" controls></video></div>`; } else inner = `<div class="pv-placeholder">🎬 Adicione um vídeo no painel ao lado</div>`; }
  else if (type === 'button') inner = `<div class="pv-button-wrap"><span class="pv-button">${escapeHtml(block.label || 'Botão')}</span></div>`;
  else if (type === 'reviews') inner = `<div class="pv-reviews"><strong>${escapeHtml(block.title || 'Avaliações')}</strong><p class="muted">As avaliações aparecem aqui no site.</p></div>`;
  else if (type === 'store') inner = `<div class="pv-reviews"><strong>${escapeHtml(block.title || 'Itens à venda')}</strong><p class="muted">Os itens cadastrados em "Itens à venda" (desta aba) aparecem aqui no site, com botão de compra.</p></div>`;
  else if (type === 'products') inner = `<div class="pv-placeholder">Este bloco de loja foi removido. Você pode excluí-lo.</div>`;
  if (inner) sel.innerHTML = inner;
}
// ========== Services modal ==========
function openServiceModal(service = null) {
  serviceFeedback.textContent = '';
  serviceFeedback.className = 'form-feedback';
  document.getElementById('serviceId').value = service ? service.id : '';
  document.getElementById('serviceName').value = service ? service.name : '';
  document.getElementById('serviceDescription').value = service ? (service.description || '') : '';
  document.getElementById('servicePrice').value = service ? (service.price || '') : '';
  document.getElementById('serviceTag').value = service ? (service.tag || '') : '';
  document.getElementById('serviceIcon').value = service ? (service.icon || '') : '';
  document.getElementById('serviceModalTitle').textContent = service ? 'Editar serviço' : 'Novo serviço';
  openModal(serviceModal);
  setTimeout(() => document.getElementById('serviceName').focus(), 50);
}

addServiceBtn.addEventListener('click', () => openServiceModal());
serviceModalClose.addEventListener('click', () => closeModal(serviceModal));
serviceCancel.addEventListener('click', () => closeModal(serviceModal));

serviceForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('serviceId').value;
  const name = document.getElementById('serviceName').value.trim();
  if (!name) {
    serviceFeedback.textContent = 'Informe o nome do serviço.';
    serviceFeedback.className = 'form-feedback error';
    return;
  }
  const data = {
    name,
    description: document.getElementById('serviceDescription').value.trim(),
    price: document.getElementById('servicePrice').value.trim() || 'Sob orçamento',
    tag: document.getElementById('serviceTag').value.trim(),
    icon: document.getElementById('serviceIcon').value.trim() || '✦'
  };

  const services = getServicesSync();
  if (id) {
    const idx = services.findIndex(s => s.id === id);
    if (idx !== -1) services[idx] = { ...services[idx], ...data };
  } else {
    services.unshift({ id: uid(), ...data });
  }
  await saveServicesData(services);
  closeModal(serviceModal);
  renderAll();
});

servicesTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-service-action]');
  if (!btn) return;
  const services = getServicesSync();
  const service = services.find(s => s.id === btn.dataset.id);
  if (!service) return;

  if (btn.dataset.serviceAction === 'edit') {
    openServiceModal(service);
  } else if (btn.dataset.serviceAction === 'delete') {
    if (!confirm(`Excluir o serviço "${service.name}"?`)) return;
    await saveServicesData(services.filter(s => s.id !== service.id));
    renderAll();
  }
});

resetServicesBtn.addEventListener('click', async () => {
  if (!confirm('Restaurar a lista padrão de serviços?')) return;
  await saveServicesData(defaultServices());
  renderAll();
});

// ========== Modal helpers ==========
function openModal(el) {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeModal(el) {
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal-overlay.open')) document.body.style.overflow = '';
}
[orderModal, serviceModal, document.getElementById('reviewModal'), document.getElementById('storeItemModal')].forEach(el => {
    if (!el) return;
  el.addEventListener('click', async (e) => { if (e.target === el) closeModal(el); });
});
document.addEventListener('keydown', async (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(closeModal);
  }
});

// ========== Generic content blocks (add / edit / remove) ==========
const SOCIAL_NETWORKS = [
  { key: 'whatsapp', label: 'WhatsApp', icon: '📱' },
  { key: 'instagram', label: 'Instagram', icon: '📸' },
  { key: 'facebook', label: 'Facebook', icon: '📘' },
  { key: 'tiktok', label: 'TikTok', icon: '🎵' },
  { key: 'youtube', label: 'YouTube', icon: '▶️' },
  { key: 'telegram', label: 'Telegram', icon: '✈️' },
  { key: 'email', label: 'E-mail', icon: '✉️' },
  { key: 'phone', label: 'Telefone', icon: '☎️' },
  { key: 'address', label: 'Endereço', icon: '📍' },
  { key: 'hours', label: 'Horário', icon: '🕒' },
  { key: 'custom', label: 'Outro (personalizado)', icon: '✦' }
];

function inferNetworkKey(label) {
  const text = String(label || '').toLowerCase();
  const found = SOCIAL_NETWORKS.find(n => text.includes(n.key) || text.includes(n.label.toLowerCase()));
  return found ? found.key : 'custom';
}

const FIELD_TYPES = [
  { value: 'text', label: 'Texto' },
  { value: 'tel', label: 'Telefone' },
  { value: 'email', label: 'E-mail' },
  { value: 'number', label: 'Número' },
  { value: 'date', label: 'Data' },
  { value: 'textarea', label: 'Texto longo' },
  { value: 'service', label: 'Lista de serviços' }
];

const ORDER_COLUMN_KEYS = [
  { value: 'id', label: 'Pedido' },
  { value: 'name', label: 'Cliente' },
  { value: 'phone', label: 'Telefone' },
  { value: 'email', label: 'E-mail' },
  { value: 'service', label: 'Serviço' },
  { value: 'deadline', label: 'Prazo' },
  { value: 'details', label: 'Descrição' },
  { value: 'createdAt', label: 'Data' },
  { value: 'status', label: 'Status' }
];

const BLOCK_DEFS = {
  stats: {
    title: 'Estatística',
    table: 'statsTableBody', empty: 'statsEmpty',
    get: c => Array.isArray(c.hero?.stats) ? c.hero.stats : [],
    set: (c, arr) => { c.hero = c.hero || {}; c.hero.stats = arr; },
    fields: [
      { key: 'number', label: 'Número', placeholder: 'Ex: 100+' },
      { key: 'label', label: 'Legenda', placeholder: 'Ex: Clientes atendidos' }
    ]
  },
  heroChecklist: {
    title: 'Item do card',
    table: 'heroChecklistTableBody', empty: 'heroChecklistEmpty',
    get: c => Array.isArray(c.hero?.cardChecklist) ? c.hero.cardChecklist : [],
    set: (c, arr) => { c.hero = c.hero || {}; c.hero.cardChecklist = arr; },
    defaults: { icon: '✓', iconImage: '', text: 'Novo item' },
    fields: [
      { key: 'icon', label: 'Ícone (emoji ou texto)', placeholder: 'Ex: ✓' },
      { key: 'iconImage', label: 'Ou ícone personalizado (URL)', type: 'image', placeholder: 'https://...png (opcional)' },
      { key: 'text', label: 'Texto do item', placeholder: 'Ex: Orçamento sem compromisso' }
    ]
  },
  heroAvatars: {
    title: 'Avatar',
    table: 'heroAvatarsTableBody', empty: 'heroAvatarsEmpty',
    get: c => Array.isArray(c.hero?.cardAvatars) ? c.hero.cardAvatars : [],
    set: (c, arr) => { c.hero = c.hero || {}; c.hero.cardAvatars = arr; },
    defaults: { initial: 'A', color: '#3b82f6', image: '' },
    fields: [
      { key: 'image', label: 'Foto do avatar (URL)', type: 'image', placeholder: 'https://...png (opcional)' },
      { key: 'initial', label: 'Inicial', placeholder: 'Ex: A' },
      { key: 'color', label: 'Cor (hex)', placeholder: 'Ex: #3b82f6' }
    ]
  },
  features: {
    title: 'Diferencial',
    table: 'featuresTableBody', empty: 'featuresEmpty',
    get: c => Array.isArray(c.features) ? c.features : [],
    set: (c, arr) => { c.features = arr; },
    fields: [
      { key: 'icon', label: 'Ícone (emoji)', placeholder: 'Ex: ⚡' },
      { key: 'title', label: 'Título', placeholder: 'Ex: Agilidade' },
      { key: 'description', label: 'Descrição', type: 'textarea', placeholder: 'Descreva o diferencial' }
    ]
  },
  channels: {
    title: 'Canal de contato',
    table: 'channelsTableBody', empty: 'channelsEmpty',
    get: c => Array.isArray(c.contact?.channels) ? c.contact.channels : [],
    set: (c, arr) => { c.contact = c.contact || {}; c.contact.channels = arr; },
    fields: [
      {
        key: 'network', label: 'Rede social / tipo', type: 'select',
        options: SOCIAL_NETWORKS.map(n => ({ value: n.key, label: n.label }))
      },
      { key: 'icon', label: 'Ícone (emoji)', placeholder: 'Preenchido automaticamente' },
      { key: 'label', label: 'Nome exibido', placeholder: 'Ex: Instagram' },
      { key: 'value', label: 'Valor / link', placeholder: 'Ex: @minhaempresa ou https://...' }
    ]
  },
  footerLinks: {
    title: 'Link do rodapé',
    table: 'footerLinksTableBody', empty: 'footerLinksEmpty',
    get: c => Array.isArray(c.footer?.links) ? c.footer.links : [],
    set: (c, arr) => { c.footer = c.footer || {}; c.footer.links = arr; },
    fields: [
      { key: 'label', label: 'Rótulo', placeholder: 'Ex: Início' },
      { key: 'url', label: 'URL', placeholder: 'Ex: #inicio ou https://...' }
    ]
  },
  requestFields: {
    title: 'Campo do pedido',
    table: 'requestFieldsTableBody', empty: 'requestFieldsEmpty',
    get: c => Array.isArray(c.requestFields) ? c.requestFields : [],
    set: (c, arr) => { c.requestFields = arr; },
    defaults: { key: 'novo_campo', label: 'Novo campo', type: 'text', placeholder: '', required: false, enabled: true },
    fields: [
      { key: 'label', label: 'Nome exibido', placeholder: 'Ex: Empresa' },
      { key: 'key', label: 'Identificador (sem espaços)', placeholder: 'Ex: empresa' },
      { key: 'type', label: 'Tipo', type: 'select', options: FIELD_TYPES },
      { key: 'placeholder', label: 'Placeholder / dica', placeholder: 'Ex: Digite o nome da empresa' },
      { key: 'required', label: 'Obrigatório', type: 'check' },
      { key: 'enabled', label: 'Mostrar no formulário', type: 'check' }
    ]
  },
  socialLinks: {
    title: 'Rede social',
    table: 'socialLinksTableBody', empty: 'socialLinksEmpty',
    get: c => Array.isArray(c.socialLinks) ? c.socialLinks : [],
    set: (c, arr) => { c.socialLinks = arr; },
    defaults: { network: 'custom', icon: '✦', label: '', url: '' },
    fields: [
      {
        key: 'network', label: 'Rede', type: 'select',
        options: SOCIAL_NETWORKS.map(n => ({ value: n.key, label: n.label }))
      },
      { key: 'icon', label: 'Ícone (emoji)', placeholder: 'Preenchido automaticamente' },
      { key: 'label', label: 'Nome do botão', placeholder: 'Ex: Instagram' },
      { key: 'url', label: 'Link', placeholder: 'https://... ou @usuario' }
    ]
  },
  adminOrderColumns: {
    title: 'Coluna dos pedidos',
    table: 'orderColumnsTableBody', empty: 'orderColumnsEmpty',
    get: c => Array.isArray(c.adminOrderColumns) ? c.adminOrderColumns : [],
    set: (c, arr) => { c.adminOrderColumns = arr; },
    defaults: { key: 'name', label: 'Cliente' },
    fields: [
      { key: 'key', label: 'Informação', type: 'select', options: ORDER_COLUMN_KEYS },
      { key: 'label', label: 'Nome da coluna', placeholder: 'Ex: Cliente' }
    ]
  }
};

const blockModal = document.getElementById('blockModal');
const blockModalClose = document.getElementById('blockModalClose');
const blockCancel = document.getElementById('blockCancel');
const blockForm = document.getElementById('blockForm');
const blockFields = document.getElementById('blockFields');
const blockFeedback = document.getElementById('blockFeedback');
const blockModalTitle = document.getElementById('blockModalTitle');

let currentBlockType = null;
let currentBlockId = null;

function renderBlocks() {
  const c = getSiteContent();
  Object.entries(BLOCK_DEFS).forEach(([type, def]) => {
    const body = document.getElementById(def.table);
    const empty = document.getElementById(def.empty);
    if (!body) return;
    const list = def.get(c);
    if (empty) empty.style.display = list.length ? 'none' : 'block';

    body.innerHTML = list.map((item, idx) => {
      const cells = def.fields.map(f => {
        let value = String(item[f.key] ?? '');
        if (f.type === 'check') value = item[f.key] ? 'Sim' : 'Não';
        if (f.type === 'image' && value) {
          return `<td><img class="cell-image" src="${escapeHtml(value)}" alt=""></td>`;
        }
        if (f.type === 'image') return `<td><span class="cell-sub">-</span></td>`;
        if (f.key === 'network') {
          value = value ? (SOCIAL_NETWORKS.find(n => n.key === value)?.label || value) : (SOCIAL_NETWORKS.find(n => n.key === inferNetworkKey(item.label))?.label || '-');
        }
        if (f.key === 'description') return `<td><span class="cell-sub cell-limit">${escapeHtml(value)}</span></td>`;
        return `<td>${escapeHtml(value || '-')}</td>`;
      }).join('');
      return `
        <tr>
          ${cells}
          <td>
            <div class="table-actions">
              <div class="updown">
                <button class="btn btn-ghost btn-sm" data-block-move="up" data-type="${type}" data-id="${escapeHtml(item.id)}" title="Subir">▲</button>
                <button class="btn btn-ghost btn-sm" data-block-move="down" data-type="${type}" data-id="${escapeHtml(item.id)}" title="Descer">▼</button>
              </div>
              <button class="btn btn-ghost btn-sm" data-block-edit="${type}" data-id="${escapeHtml(item.id)}">Editar</button>
              <button class="btn btn-danger btn-sm" data-block-delete="${type}" data-id="${escapeHtml(item.id)}">Excluir</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  });
}

function openBlockModal(type, item = null) {
  const def = BLOCK_DEFS[type];
  if (!def) return;
  currentBlockType = type;
  currentBlockId = item ? item.id : null;
  blockFeedback.textContent = '';
  blockFeedback.className = 'form-feedback';
  blockModalTitle.textContent = item ? `Editar ${def.title.toLowerCase()}` : `Novo ${def.title.toLowerCase()}`;

  blockFields.innerHTML = def.fields.map(f => {
    let value = item ? (item[f.key] ?? '') : (def.defaults?.[f.key] ?? '');
    if (type === 'channels' && f.key === 'network' && !value) value = inferNetworkKey(item?.label);
    if (f.type === 'select') {
      const options = (f.options || []).map(o =>
        `<option value="${escapeHtml(o.value)}" ${String(value) === o.value ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
      ).join('');
      const marker = (type === 'adminOrderColumns' && f.key === 'key') ? ' data-type-col' : '';
      return `<label class="field"><span>${escapeHtml(f.label)}</span><select data-block-key="${f.key}"${marker}>${options}</select></label>`;
    }
    if (f.type === 'check') {
      const checked = value === true || value === 'true' || value === '1' ? 'checked' : '';
      return `<label class="toggle-row" style="padding:6px 0;"><input type="checkbox" data-block-key="${f.key}" ${checked}><span>${escapeHtml(f.label)}</span></label>`;
    }
    if (f.type === 'textarea') {
      return `<label class="field"><span>${escapeHtml(f.label)}</span><textarea data-block-key="${f.key}" rows="3" placeholder="${escapeHtml(f.placeholder || '')}">${escapeHtml(value)}</textarea></label>`;
    }
    if (f.type === 'image') {
      return `<label class="field"><span>${escapeHtml(f.label)}</span>
        <input type="text" data-block-key="${f.key}" value="${escapeHtml(value)}" placeholder="${escapeHtml(f.placeholder || '')}">
        <input type="file" accept="image/*" data-block-file-key="${f.key}" class="block-file-input">
      </label>`;
    }
    return `<label class="field"><span>${escapeHtml(f.label)}</span><input type="text" data-block-key="${f.key}" value="${escapeHtml(value)}" placeholder="${escapeHtml(f.placeholder || '')}"></label>`;
  }).join('');

  const networkSelect = blockFields.querySelector('[data-block-key="network"]');
  if (networkSelect) {
    networkSelect.addEventListener('change', async () => {
      const net = SOCIAL_NETWORKS.find(n => n.key === networkSelect.value);
      if (!net || net.key === 'custom') return;
      const icon = blockFields.querySelector('[data-block-key="icon"]');
      const label = blockFields.querySelector('[data-block-key="label"]');
      if (icon) icon.value = net.icon;
      if (label) label.value = net.label;
    });
  }

  const columnSelect = blockFields.querySelector('[data-block-key="key"][data-type-col]');
  if (columnSelect) {
    columnSelect.addEventListener('change', async () => {
      const label = blockFields.querySelector('[data-block-key="label"]');
      if (label) label.value = columnSelect.selectedOptions[0]?.textContent || label.value;
    });
  }

  blockFields.querySelectorAll('[data-block-file-key]').forEach(fileInput => {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        blockFeedback.textContent = 'Escolha uma imagem válida.';
        blockFeedback.className = 'form-feedback error';
        fileInput.value = '';
        return;
      }
      const target = blockFields.querySelector(`[data-block-key="${fileInput.dataset.blockFileKey}"]`);
      const reader = new FileReader();
      reader.onload = () => {
        if (target) target.value = String(reader.result || '');
        blockFeedback.textContent = 'Ícone carregado. Clique em "Salvar bloco" para aplicar.';
        blockFeedback.className = 'form-feedback success';
      };
      reader.readAsDataURL(file);
    });
  });

  openModal(blockModal);
  setTimeout(() => blockFields.querySelector('input, textarea, select')?.focus(), 50);
}

blockModalClose.addEventListener('click', () => closeModal(blockModal));
blockCancel.addEventListener('click', () => closeModal(blockModal));

// (login demo note removed)

blockForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const def = BLOCK_DEFS[currentBlockType];
  if (!def) return;
  const values = {};
  blockFields.querySelectorAll('[data-block-key]').forEach(el => {
    values[el.dataset.blockKey] = el.type === 'checkbox' ? el.checked : el.value.trim();
  });
  if (!Object.values(values).some(Boolean)) {
    blockFeedback.textContent = 'Preencha pelo menos um campo.';
    blockFeedback.className = 'form-feedback error';
    return;
  }
  if (currentBlockType === 'socialLinks' && !values.url) {
    blockFeedback.textContent = 'Informe o link da rede social para o botão funcionar.';
    blockFeedback.className = 'form-feedback error';
    return;
  }

  const c = getSiteContent();
  const list = def.get(c).map(x => ({ ...x }));
  if (currentBlockId) {
    const idx = list.findIndex(x => x.id === currentBlockId);
    if (idx !== -1) list[idx] = { ...list[idx], ...values };
  } else {
    list.push({ id: uid(), ...(def.defaults || {}), ...values });
  }
  def.set(c, list);
  setSiteContent(c);
  closeModal(blockModal);
  renderAll();
  applySiteContentForm();
});

document.querySelectorAll('[data-add-block]').forEach(btn => {
  btn.addEventListener('click', () => openBlockModal(btn.dataset.addBlock));
});

const SOCIAL_PRESET_URLS = {
  instagram: 'https://instagram.com/',
  facebook: 'https://facebook.com/',
  whatsapp: 'https://wa.me/5500000000000',
  youtube: 'https://youtube.com/',
  tiktok: 'https://tiktok.com/',
  email: 'contato@suaempresa.com'
};

document.querySelectorAll('[data-social-preset]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const key = btn.dataset.socialPreset;
    const net = SOCIAL_NETWORKS.find(n => n.key === key) || { key, label: key, icon: '✦' };
    const c = getSiteContent();
    if (!Array.isArray(c.socialLinks)) c.socialLinks = [];
    c.socialLinks.push({
      id: uid(),
      network: key,
      icon: net.icon,
      label: net.label,
      url: SOCIAL_PRESET_URLS[key] || ''
    });
    await setSiteContent(c);
    renderBlocks();
    applySiteContentForm();
    siteContentFeedback.textContent = `Botão ${net.label} adicionado. Ajuste o link na tabela e salve.`;
    siteContentFeedback.className = 'form-feedback success';
  });
});

document.querySelectorAll('.admin-section').forEach(section => {
  section.addEventListener('click', async (e) => {
    const edit = e.target.closest('[data-block-edit]');
    const del = e.target.closest('[data-block-delete]');
    const move = e.target.closest('[data-block-move]');
    if (!edit && !del && !move) return;

    const type = edit?.dataset.blockEdit || del?.dataset.blockDelete || move?.dataset.type;
    const def = BLOCK_DEFS[type];
    const id = edit?.dataset.id || del?.dataset.id || move?.dataset.id;
    if (!def) return;
    const c = getSiteContent();
    const list = def.get(c).map(x => ({ ...x }));
    const idx = list.findIndex(x => x.id === id);
    if (idx === -1) return;

    if (edit) { openBlockModal(type, list[idx]); return; }
    if (del) {
      if (!confirm(`Excluir este ${def.title.toLowerCase()}?`)) return;
      list.splice(idx, 1);
    } else if (move) {
      const target = move.dataset.blockMove === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= list.length) return;
      [list[idx], list[target]] = [list[target], list[idx]];
    }
    def.set(c, list);
    setSiteContent(c);
    renderAll();
    applySiteContentForm();
  });
});

// ========== Site content ==========
function withIds(list) {
  return Array.isArray(list) ? list.map((x, i) => ({ ...x, id: x.id || ('auto_' + i) })) : list;
}

function normalizeContent(c) {
  c = c || {};
  c.hero = c.hero || {};
  c.hero.stats = withIds(c.hero.stats);
  c.hero.card = c.hero.card || {};
  c.hero.card.style = { ...(window.CARD_STYLE_DEFAULTS || {}), ...(c.hero.card.style || {}) };
  c.hero.cardChecklist = withIds(c.hero.cardChecklist);
  c.hero.cardAvatars = withIds(c.hero.cardAvatars);
  c.features = withIds(c.features);
  c.contact = c.contact || {};
  c.contact.channels = withIds(c.contact.channels);
  c.socialLinks = withIds(c.socialLinks);
  c.footer = c.footer || {};
  c.footer.links = withIds(c.footer.links);
  c.requestFields = withIds(c.requestFields);
  c.adminOrderColumns = withIds(c.adminOrderColumns);
  c.reviews = withIds(c.reviews);
  c.customTabs = withIds(c.customTabs);
  c.storeItems = withIds(c.storeItems);
  return c;
}

function getSiteContent() {
  if (window.Store && window.Store.isReady() && _cache.content) return normalizeContent(_cache.content);
  const c = (typeof window.loadSiteContent === 'function') ? window.loadSiteContent() : (window.DEFAULT_SITE_CONTENT || {});
  return normalizeContent(c);
}
async function setSiteContent(content) {
  _cache.content = normalizeContent(content);
  if (window.Store && window.Store.isReady()) { await window.Store.saveContent(content); return; }
  if (typeof window.saveSiteContent === 'function') window.saveSiteContent(content);
  else localStorage.setItem('site_demo_content_v1', JSON.stringify(content));
}
async function resetSiteContent() {
  if (window.Store && window.Store.isReady()) { _cache.content = normalizeContent(await window.Store.resetContent()); return _cache.content; }
  if (typeof window.resetSiteContent === 'function') return window.resetSiteContent();
  return window.DEFAULT_SITE_CONTENT || {};
}

const siteContentForm = document.getElementById('siteContentForm');
const siteContentFeedback = document.getElementById('siteContentFeedback');
const resetContentBtn = document.getElementById('resetContentBtn');
const scApplyJsonBtn = document.getElementById('scApplyJsonBtn');
const scRefreshJsonBtn = document.getElementById('scRefreshJsonBtn');

const sc = {
  metaTitle: document.getElementById('scMetaTitle'),
  brandName: document.getElementById('scBrandName'),
  brandTagline: document.getElementById('scBrandTagline'),
  brandLogo: document.getElementById('scBrandLogo'),
  brandLogoFile: document.getElementById('scBrandLogoFile'),
  themeAccent: document.getElementById('scThemeAccent'),
  themeBg: document.getElementById('scThemeBg'),
  heroEyebrow: document.getElementById('scHeroEyebrow'),
  heroPrefix: document.getElementById('scHeroPrefix'),
  heroHighlight: document.getElementById('scHeroHighlight'),
  heroPrimaryBtn: document.getElementById('scHeroPrimaryBtn'),
  heroSecondaryBtn: document.getElementById('scHeroSecondaryBtn'),
  heroSubtitle: document.getElementById('scHeroSubtitle'),
  heroCardStatus: document.getElementById('scHeroCardStatus'),
  heroCardTitle: document.getElementById('scHeroCardTitle'),
  heroCardText: document.getElementById('scHeroCardText'),
  heroCardFooter: document.getElementById('scHeroCardFooter'),
  heroCardStatusIcon: document.getElementById('scHeroCardStatusIcon'),
  heroCardStatusIconFile: document.getElementById('scHeroCardStatusIconFile'),
  cardBgStart: document.getElementById('scCardBgStart'),
  cardBgEnd: document.getElementById('scCardBgEnd'),
  cardBorder: document.getElementById('scCardBorder'),
  cardStatusColor: document.getElementById('scCardStatusColor'),
  cardStatusBg: document.getElementById('scCardStatusBg'),
  cardStatusBorder: document.getElementById('scCardStatusBorder'),
  cardStatusDot: document.getElementById('scCardStatusDot'),
  cardTitleColor: document.getElementById('scCardTitleColor'),
  cardTextColor: document.getElementById('scCardTextColor'),
  cardCheckColor: document.getElementById('scCardCheckColor'),
  cardCheckBg: document.getElementById('scCardCheckBg'),
  cardCheckText: document.getElementById('scCardCheckText'),
  cardFooterColor: document.getElementById('scCardFooterColor'),
  avatarBorder: document.getElementById('scAvatarBorder'),
  heroBg: document.getElementById('scHeroBg'),
  heroBgFile: document.getElementById('scHeroBgFile'),
  servicesTitle: document.getElementById('scServicesTitle'),
  servicesSubtitle: document.getElementById('scServicesSubtitle'),
  requestTitle: document.getElementById('scRequestTitle'),
  requestSubtitle: document.getElementById('scRequestSubtitle'),
  requestBtn: document.getElementById('scRequestBtn'),
  contactTitle: document.getElementById('scContactTitle'),
  contactSubtitle: document.getElementById('scContactSubtitle'),
  contactCtaTitle: document.getElementById('scContactCtaTitle'),
  contactCtaText: document.getElementById('scContactCtaText'),
  contactCtaBtn: document.getElementById('scContactCtaBtn'),
  visHeroCard: document.getElementById('scVisHeroCard'),
  visStats: document.getElementById('scVisStats'),
  visFeatures: document.getElementById('scVisFeatures'),
  visContactCta: document.getElementById('scVisContactCta'),
  visSocial: document.getElementById('scVisSocial'),
  visFooterLinks: document.getElementById('scVisFooterLinks'),
  footerCopyright: document.getElementById('scFooterCopyright'),
  footerNote: document.getElementById('scFooterNote'),
  advancedJson: document.getElementById('scAdvancedJson')
};

function setVal(el, v) { if (el) el.value = v ?? ''; }
function getVal(el) { return el ? el.value : ''; }
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
function setColor(el, v, fallback) { if (el) el.value = HEX_COLOR.test(String(v || '')) ? v : (fallback || '#000000'); }
function getColor(el, fallback) { return el && HEX_COLOR.test(el.value) ? el.value : (fallback || ''); }

function applySiteContentForm() {
  if (!siteContentForm) return;
  const c = getSiteContent();
  // update admin header brand/logo
  const adminMark = document.getElementById('adminBrandMark');
  const adminName = document.getElementById('adminBrandName');
  const logoUrl = (c.brand?.logoUrl || '').trim();
  const mark = ((c.brand?.name || 'A').trim().charAt(0) || 'A').toUpperCase();
  if (adminMark) {
    if (logoUrl) {
      adminMark.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img">`;
      adminMark.classList.add('has-logo');
    } else {
      adminMark.textContent = mark;
      adminMark.classList.remove('has-logo');
    }
  }
  if (adminName) adminName.textContent = (c.brand?.name || 'Admin') + ' (Admin)';
  setVal(sc.metaTitle, c.meta?.title);
  setVal(sc.brandName, c.brand?.name);
  setVal(sc.brandTagline, c.brand?.tagline);
  setVal(sc.brandLogo, c.brand?.logoUrl);
  if (sc.brandLogoFile) sc.brandLogoFile.value = '';
  setVal(sc.themeAccent, c.theme?.accent);
  setVal(sc.themeBg, c.theme?.background);
  setVal(sc.heroEyebrow, c.hero?.eyebrow);
  setVal(sc.heroPrefix, c.hero?.titlePrefix);
  setVal(sc.heroHighlight, c.hero?.highlight);
  setVal(sc.heroPrimaryBtn, c.hero?.primaryButton);
  setVal(sc.heroSecondaryBtn, c.hero?.secondaryButton);
  setVal(sc.heroSubtitle, c.hero?.subtitle);
  setVal(sc.heroCardStatus, c.hero?.card?.status);
  setVal(sc.heroCardTitle, c.hero?.card?.title);
  setVal(sc.heroCardText, c.hero?.card?.text);
  setVal(sc.heroCardFooter, c.hero?.card?.footer);
  setVal(sc.heroCardStatusIcon, c.hero?.card?.statusIcon);
  if (sc.heroCardStatusIconFile) sc.heroCardStatusIconFile.value = '';
  const cs = c.hero?.card?.style || {};
  const defs = window.CARD_STYLE_DEFAULTS || {};
  setColor(sc.cardBgStart, cs.backgroundStart, defs.backgroundStart);
  setColor(sc.cardBgEnd, cs.backgroundEnd, defs.backgroundEnd);
  setColor(sc.cardBorder, cs.borderColor, defs.borderColor);
  setColor(sc.cardStatusColor, cs.statusColor, defs.statusColor);
  setColor(sc.cardStatusBg, cs.statusBackground, defs.statusBackground);
  setColor(sc.cardStatusBorder, cs.statusBorderColor, defs.statusBorderColor);
  setColor(sc.cardStatusDot, cs.statusDotColor, defs.statusDotColor);
  setColor(sc.cardTitleColor, cs.titleColor, defs.titleColor);
  setColor(sc.cardTextColor, cs.textColor, defs.textColor);
  setColor(sc.cardCheckColor, cs.checkColor, defs.checkColor);
  setColor(sc.cardCheckBg, cs.checkBackground, defs.checkBackground);
  setColor(sc.cardCheckText, cs.checkTextColor, defs.checkTextColor);
  setColor(sc.cardFooterColor, cs.footerColor, defs.footerColor);
  setColor(sc.avatarBorder, cs.avatarBorderColor, defs.avatarBorderColor);
  setVal(sc.heroBg, c.hero?.backgroundImage);
  if (sc.heroBgFile) sc.heroBgFile.value = '';

  setVal(sc.servicesTitle, c.servicesSection?.title);
  setVal(sc.servicesSubtitle, c.servicesSection?.subtitle);
  setVal(sc.requestTitle, c.requestSection?.title);
  setVal(sc.requestSubtitle, c.requestSection?.subtitle);
  setVal(sc.requestBtn, c.requestSection?.button);
  setVal(sc.contactTitle, c.contact?.title);
  setVal(sc.contactSubtitle, c.contact?.subtitle);
  setVal(sc.contactCtaTitle, c.contact?.ctaTitle);
  setVal(sc.contactCtaText, c.contact?.ctaText);
  setVal(sc.contactCtaBtn, c.contact?.ctaButton);
  const vis = c.visibility || {};
  const setCheck = (el, val) => { if (el) el.checked = val !== false; };
  setCheck(sc.visHeroCard, vis.heroCard);
  setCheck(sc.visStats, vis.stats);
  setCheck(sc.visFeatures, vis.features);
  setCheck(sc.visContactCta, vis.contactCta);
  setCheck(sc.visSocial, vis.social);
  setCheck(sc.visFooterLinks, vis.footerLinks);
  setVal(sc.footerCopyright, c.footer?.copyright);
  setVal(sc.footerNote, c.footer?.note);
  setVal(sc.advancedJson, JSON.stringify(c, null, 2));
}

function collectSiteContent() {
  const base = getSiteContent();
  const c = JSON.parse(JSON.stringify(base || {}));
  c.meta = c.meta || {};
  c.brand = c.brand || {};
  c.theme = c.theme || {};
  c.hero = c.hero || {};
  c.servicesSection = c.servicesSection || {};
  c.requestSection = c.requestSection || {};
  c.contact = c.contact || {};
  c.footer = c.footer || {};

  c.meta.title = getVal(sc.metaTitle).trim() || c.meta.title;
  c.brand.name = getVal(sc.brandName).trim() || c.brand.name;
  c.brand.tagline = getVal(sc.brandTagline).trim();
  c.brand.logoUrl = getVal(sc.brandLogo).trim();
  c.theme.accent = getVal(sc.themeAccent).trim() || c.theme.accent;
  c.theme.background = getVal(sc.themeBg).trim() || c.theme.background;

  c.hero.eyebrow = getVal(sc.heroEyebrow).trim();
  c.hero.titlePrefix = getVal(sc.heroPrefix);
  c.hero.highlight = getVal(sc.heroHighlight).trim();
  c.hero.primaryButton = getVal(sc.heroPrimaryBtn).trim();
  c.hero.secondaryButton = getVal(sc.heroSecondaryBtn).trim();
  c.hero.subtitle = getVal(sc.heroSubtitle).trim();
  c.hero.card = c.hero.card || {};
  c.hero.card.status = getVal(sc.heroCardStatus).trim();
  c.hero.card.title = getVal(sc.heroCardTitle).trim();
  c.hero.card.text = getVal(sc.heroCardText).trim();
  c.hero.card.footer = getVal(sc.heroCardFooter).trim();
  c.hero.card.statusIcon = getVal(sc.heroCardStatusIcon).trim();
  c.hero.card.style = {
    ...c.hero.card.style,
    backgroundStart: getColor(sc.cardBgStart),
    backgroundEnd: getColor(sc.cardBgEnd),
    borderColor: getColor(sc.cardBorder),
    statusColor: getColor(sc.cardStatusColor),
    statusBackground: getColor(sc.cardStatusBg),
    statusBorderColor: getColor(sc.cardStatusBorder),
    statusDotColor: getColor(sc.cardStatusDot),
    titleColor: getColor(sc.cardTitleColor),
    textColor: getColor(sc.cardTextColor),
    checkColor: getColor(sc.cardCheckColor),
    checkBackground: getColor(sc.cardCheckBg),
    checkTextColor: getColor(sc.cardCheckText),
    footerColor: getColor(sc.cardFooterColor),
    avatarBorderColor: getColor(sc.avatarBorder)
  };
  c.hero.backgroundImage = getVal(sc.heroBg).trim();
  // stats, features, channels e links são gerenciados na seção de blocos

  c.servicesSection.title = getVal(sc.servicesTitle).trim();
  c.servicesSection.subtitle = getVal(sc.servicesSubtitle).trim();
  c.requestSection.title = getVal(sc.requestTitle).trim();
  c.requestSection.subtitle = getVal(sc.requestSubtitle).trim();
  c.requestSection.button = getVal(sc.requestBtn).trim();
  c.contact.title = getVal(sc.contactTitle).trim();
  c.contact.subtitle = getVal(sc.contactSubtitle).trim();
  c.contact.ctaTitle = getVal(sc.contactCtaTitle).trim();
  c.contact.ctaText = getVal(sc.contactCtaText).trim();
  c.contact.ctaButton = getVal(sc.contactCtaBtn).trim();
  c.visibility = {
    heroCard: !!(sc.visHeroCard && sc.visHeroCard.checked),
    stats: !!(sc.visStats && sc.visStats.checked),
    features: !!(sc.visFeatures && sc.visFeatures.checked),
    contactCta: !!(sc.visContactCta && sc.visContactCta.checked),
    social: !!(sc.visSocial && sc.visSocial.checked),
    footerLinks: !!(sc.visFooterLinks && sc.visFooterLinks.checked)
  };
  c.footer.copyright = getVal(sc.footerCopyright).trim();
  c.footer.note = getVal(sc.footerNote).trim();

  // Avaliações são gerenciadas pelo modal próprio e já estão em "c".

  if (!Array.isArray(c.customTabs)) c.customTabs = [];
  return c;
}

if (siteContentForm) {
  siteContentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    siteContentFeedback.className = 'form-feedback';
    try {
      const c = collectSiteContent();
      await setSiteContent(c);
      setVal(sc.advancedJson, JSON.stringify(c, null, 2));
      siteContentFeedback.textContent = 'Conteúdo salvo. Atualize a página do site para ver as mudanças.';
      siteContentFeedback.classList.add('success');
      applySiteContentForm();
      renderStats();
      renderTabs();
    } catch (err) {
      siteContentFeedback.textContent = err.message || 'Erro ao salvar.';
      siteContentFeedback.classList.add('error');
    }
  });
}

if (resetContentBtn) {
  resetContentBtn.addEventListener('click', async () => {
    if (!confirm('Restaurar o conteúdo padrão do site?')) return;
    const def = resetSiteContent();
    applySiteContentFormWith(def);
    siteContentFeedback.textContent = 'Conteúdo padrão carregado no formulário. Clique em "Salvar conteúdo" para aplicar.';
    siteContentFeedback.className = 'form-feedback success';
  });
}

function applySiteContentFormWith(c) {
  // Save the default content so the form can be filled and the user can still adjust it
  setSiteContent(c);
  applySiteContentForm();
  renderAll();
}

if (scApplyJsonBtn) {
  scApplyJsonBtn.addEventListener('click', async () => {
    siteContentFeedback.className = 'form-feedback';
    try {
      const raw = getVal(sc.advancedJson).trim();
      if (!raw) throw new Error('JSON vazio.');
      const parsed = JSON.parse(raw);
      const merged = (typeof window.mergeSiteContent === 'function') ? window.mergeSiteContent(parsed) : parsed;
      setSiteContent(merged);
      applySiteContentForm();
      renderAll();
      siteContentFeedback.textContent = 'JSON aplicado e salvo.';
      siteContentFeedback.classList.add('success');
    } catch (err) {
      siteContentFeedback.textContent = 'JSON inválido: ' + err.message;
      siteContentFeedback.classList.add('error');
    }
  });
}

if (scRefreshJsonBtn) {
  scRefreshJsonBtn.addEventListener('click', async () => {
    try {
      setVal(sc.advancedJson, JSON.stringify(collectSiteContent(), null, 2));
      siteContentFeedback.textContent = 'JSON atualizado a partir do formulário.';
      siteContentFeedback.className = 'form-feedback success';
    } catch (err) {
      siteContentFeedback.textContent = err.message;
      siteContentFeedback.className = 'form-feedback error';
    }
  });
}

if (sc.brandLogoFile) {
  sc.brandLogoFile.addEventListener('change', async () => {
    const file = sc.brandLogoFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      siteContentFeedback.textContent = 'Selecione uma imagem válida para a logo.';
      siteContentFeedback.className = 'form-feedback error';
      sc.brandLogoFile.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      sc.brandLogo.value = String(reader.result || '');
      siteContentFeedback.textContent = 'Logo carregada. Clique em "Salvar conteúdo" para aplicar.';
      siteContentFeedback.className = 'form-feedback success';
    };
    reader.readAsDataURL(file);
  });
}

if (sc.heroBgFile) {
  sc.heroBgFile.addEventListener('change', async () => {
    const file = sc.heroBgFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      siteContentFeedback.textContent = 'Selecione uma imagem válida para o fundo.';
      siteContentFeedback.className = 'form-feedback error';
      sc.heroBgFile.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      sc.heroBg.value = String(reader.result || '');
      siteContentFeedback.textContent = 'Foto de fundo carregada. Clique em "Salvar conteúdo" para aplicar.';
      siteContentFeedback.className = 'form-feedback success';
    };
    reader.readAsDataURL(file);
  });
}

if (sc.heroCardStatusIconFile) {
  sc.heroCardStatusIconFile.addEventListener('change', async () => {
    const file = sc.heroCardStatusIconFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      siteContentFeedback.textContent = 'Selecione uma imagem válida para o ícone do selo.';
      siteContentFeedback.className = 'form-feedback error';
      sc.heroCardStatusIconFile.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      sc.heroCardStatusIcon.value = String(reader.result || '');
      siteContentFeedback.textContent = 'Ícone do selo carregado. Clique em "Salvar conteúdo" para aplicar.';
      siteContentFeedback.className = 'form-feedback success';
    };
    reader.readAsDataURL(file);
  });
}

// ========== Intro video ==========
function normalizeSettings(raw) {
  const base = { introEnabled: true, desktop: { source: 'url', url: DEFAULT_VIDEO }, mobile: { source: 'url', url: '' } };
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, introEnabled: typeof raw.introEnabled === 'boolean' ? raw.introEnabled : true };
  if (raw.desktop && typeof raw.desktop === 'object') {
    s.desktop = { source: raw.desktop.source === 'upload' ? 'upload' : 'url', url: typeof raw.desktop.url === 'string' ? raw.desktop.url : DEFAULT_VIDEO };
  }
  if (raw.mobile && typeof raw.mobile === 'object') {
    s.mobile = { source: raw.mobile.source === 'upload' ? 'upload' : 'url', url: typeof raw.mobile.url === 'string' ? raw.mobile.url : '' };
  }
  return s;
}
async function loadSettings() {
  try {
    if (window.Store && window.Store.isReady()) {
      const remote = await window.Store.getSettings();
      if (remote) return normalizeSettings(remote);
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    return normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch (e) { return normalizeSettings(null); }
}
async function saveSettings(s) {
  if (window.Store && window.Store.isReady()) { await window.Store.saveSettings(s); return; }
  saveJSON(SETTINGS_KEY, s);
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbSet(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(value, key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const err = tx.error; db.close(); reject(err); };
  });
}
async function idbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => { const v = req.result; db.close(); resolve(v); };
    req.onerror = () => { const err = req.error; db.close(); reject(err); };
  });
}
async function idbDelete(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const err = tx.error; db.close(); reject(err); };
  });
}

const introForm = document.getElementById('introForm');
const introFeedback = document.getElementById('introFeedback');
const introEnabled = document.getElementById('introEnabled');
const introDesktopUrl = document.getElementById('introDesktopUrl');
const introDesktopFile = document.getElementById('introDesktopFile');
const introDesktopPreview = document.getElementById('introDesktopPreview');
const introMobileUrl = document.getElementById('introMobileUrl');
const introMobileFile = document.getElementById('introMobileFile');
const introMobilePreview = document.getElementById('introMobilePreview');

let pendingDesktopFile = null;
let pendingMobileFile = null;
let previewDesktopUrl = null;
let previewMobileUrl = null;

function setPreview(kind, src) {
  const video = kind === 'desktop' ? introDesktopPreview : introMobilePreview;
  if (kind === 'desktop' && previewDesktopUrl) { URL.revokeObjectURL(previewDesktopUrl); previewDesktopUrl = null; }
  if (kind === 'mobile' && previewMobileUrl) { URL.revokeObjectURL(previewMobileUrl); previewMobileUrl = null; }
  if (!src) { video.removeAttribute('src'); video.load(); return; }
  video.src = src;
  video.load();
}

async function applyIntroForm() {
  const s = await loadSettings();
  introEnabled.checked = !!s.introEnabled;
  introDesktopUrl.value = s.desktop.source === 'url' ? (s.desktop.url || '') : (s.desktop.url || '');
  introMobileUrl.value = s.mobile.source === 'url' ? (s.mobile.url || '') : (s.mobile.url || '');
  pendingDesktopFile = null;
  pendingMobileFile = null;
  introDesktopFile.value = '';
  introMobileFile.value = '';
  introFeedback.textContent = '';
  introFeedback.className = 'form-feedback';

  let desktopUpload = false;
  if (s.desktop.source === 'upload') {
    try {
      const blob = await idbGet(INTRO_VIDEO_DESKTOP_KEY) || await idbGet('introVideoBlob');
      if (blob) {
        previewDesktopUrl = URL.createObjectURL(blob);
        introDesktopPreview.src = previewDesktopUrl;
        introDesktopPreview.load();
        desktopUpload = true;
      }
    } catch (e) { /* ignore */ }
  }
  if (!desktopUpload) setPreview('desktop', (s.desktop.url || '').trim());

  let mobileUpload = false;
  if (s.mobile.source === 'upload') {
    try {
      const blob = await idbGet(INTRO_VIDEO_MOBILE_KEY);
      if (blob) {
        previewMobileUrl = URL.createObjectURL(blob);
        introMobilePreview.src = previewMobileUrl;
        introMobilePreview.load();
        mobileUpload = true;
      }
    } catch (e) { /* ignore */ }
  }
  if (!mobileUpload) setPreview('mobile', (s.mobile.url || '').trim());
}

function handleUrl(kind) {
  const input = kind === 'desktop' ? introDesktopUrl : introMobileUrl;
  const fileInput = kind === 'desktop' ? introDesktopFile : introMobileFile;
  if (input.value.trim()) {
    if (kind === 'desktop') pendingDesktopFile = null; else pendingMobileFile = null;
    fileInput.value = '';
    setPreview(kind, input.value.trim());
  }
}
introDesktopUrl.addEventListener('input', () => handleUrl('desktop'));
introMobileUrl.addEventListener('input', () => handleUrl('mobile'));

function handleFile(kind) {
  const input = kind === 'desktop' ? introDesktopFile : introMobileFile;
  const file = input.files && input.files[0];
  if (!file) return;
  if (!file.type.startsWith('video/')) {
    introFeedback.textContent = 'Selecione um arquivo de vídeo válido.';
    introFeedback.className = 'form-feedback error';
    input.value = '';
    return;
  }
  if (kind === 'desktop') pendingDesktopFile = file; else pendingMobileFile = file;
  const url = URL.createObjectURL(file);
  if (kind === 'desktop') {
    if (previewDesktopUrl) URL.revokeObjectURL(previewDesktopUrl);
    previewDesktopUrl = url;
    introDesktopPreview.src = url;
    introDesktopPreview.load();
  } else {
    if (previewMobileUrl) URL.revokeObjectURL(previewMobileUrl);
    previewMobileUrl = url;
    introMobilePreview.src = url;
    introMobilePreview.load();
  }
  introFeedback.textContent = `Arquivo selecionado (${kind}): ${file.name}. Clique em salvar para aplicar.`;
  introFeedback.className = 'form-feedback success';
}
introDesktopFile.addEventListener('change', () => handleFile('desktop'));
introMobileFile.addEventListener('change', () => handleFile('mobile'));

async function resolveSourceForSave(kind, existing) {
  const pending = kind === 'desktop' ? pendingDesktopFile : pendingMobileFile;
  const urlInput = kind === 'desktop' ? introDesktopUrl : introMobileUrl;
  const key = kind === 'desktop' ? INTRO_VIDEO_DESKTOP_KEY : INTRO_VIDEO_MOBILE_KEY;
  const current = existing[kind] || { source: 'url', url: '' };
  const urlValue = urlInput.value.trim();

  if (pending) {
    await idbSet(key, pending);
    return { source: 'upload', url: urlValue || current.url || '' };
  }
  if (urlValue) return { source: 'url', url: urlValue };
  if (current.source === 'upload') {
    const blob = await idbGet(key);
    if (blob) return { source: 'upload', url: current.url || '' };
  }
  return { source: 'url', url: '' };
}

introForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  introFeedback.className = 'form-feedback';
  const existing = await loadSettings();
  try {
    const desktop = await resolveSourceForSave('desktop', existing);
    const mobile = await resolveSourceForSave('mobile', existing);
    const enabled = introEnabled.checked;
    const hasVideo = (desktop.source === 'upload' || !!desktop.url) || (mobile.source === 'upload' || !!mobile.url);
    if (enabled && !hasVideo) {
      introFeedback.textContent = 'Informe pelo menos um vídeo ou desative a introdução.';
      introFeedback.className = 'form-feedback error';
      return;
    }
    await saveSettings({ introEnabled: enabled, desktop, mobile });
    pendingDesktopFile = null;
    pendingMobileFile = null;
    introFeedback.textContent = 'Configurações salvas. Atualize a página inicial para ver o resultado.';
    introFeedback.className = 'form-feedback success';
    await applyIntroForm();
    introFeedback.textContent = 'Configurações salvas. Atualize a página inicial para ver o resultado.';
    introFeedback.className = 'form-feedback success';
  } catch (err) {
    console.error(err);
    introFeedback.textContent = 'Não foi possível salvar. Tente uma URL ou um arquivo menor.';
    introFeedback.className = 'form-feedback error';
  }
});

document.getElementById('resetIntroBtn').addEventListener('click', async () => {
  if (!confirm('Restaurar as configurações padrão de vídeo?')) return;
  await saveSettings({ introEnabled: true, desktop: { source: 'url', url: DEFAULT_VIDEO }, mobile: { source: 'url', url: '' } });
  try { await idbDelete(INTRO_VIDEO_DESKTOP_KEY); } catch (e) { /* ignore */ }
  try { await idbDelete(INTRO_VIDEO_MOBILE_KEY); } catch (e) { /* ignore */ }
  await applyIntroForm();
  introFeedback.textContent = 'Configurações padrão restauradas.';
  introFeedback.className = 'form-feedback success';
});

// Menu lateral: cada atalho mostra apenas a seção correspondente.
function showAdminSection(sectionId) {
  document.querySelectorAll('.admin-section').forEach(sec => {
    sec.hidden = sec.id !== sectionId;
  });
  document.querySelectorAll('.admin-side-item').forEach(btn => {
    const active = btn.dataset.section === sectionId;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });

  // Resumo: só aparece em Pedidos, e apenas com os números de pedidos.
  const stats = document.querySelector('.admin-stats');
  if (stats) stats.hidden = sectionId !== 'sectionOrders';
  document.querySelectorAll('.admin-stat').forEach((stat, idx) => {
    stat.hidden = sectionId !== 'sectionOrders' || idx < 2;
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('.admin-side-item').forEach(btn => {
  btn.addEventListener('click', () => showAdminSection(btn.dataset.section));
});

// ========== Itens à venda (por aba) ==========
function storeItems() {
  const c = getSiteContent();
  return Array.isArray(c.storeItems) ? c.storeItems : [];
}
function tabLabelById(id) {
  if (!id) return 'Todas as abas';
  const c = getSiteContent();
  const tab = (c.customTabs || []).find(t => t.id === id);
  return tab ? tab.label : '(aba removida)';
}
function renderStoreItems() {
  const tbody = document.getElementById('storeItemsTableBody');
  const empty = document.getElementById('storeItemsEmpty');
  if (!tbody || !empty) return;
  const items = storeItems();
  if (!items.length) {
    empty.style.display = 'block';
    tbody.innerHTML = '';
    return;
  }
  empty.style.display = 'none';
  tbody.innerHTML = items.map(item => {
    const active = item.active !== false;
    return `<tr>
      <td><p class="cell-title">${escapeHtml(item.name || '(sem nome)')}</p><p class="cell-sub cell-limit">${escapeHtml(item.description || '')}</p></td>
      <td>${escapeHtml(item.price || '-')}</td>
      <td><span class="cell-sub">${escapeHtml(tabLabelById(item.tabId))}</span></td>
      <td><span class="status-badge ${active ? 'status-concluido' : 'status-cancelado'}">${active ? 'Ativo' : 'Inativo'}</span></td>
      <td><div class="table-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-store-edit="${escapeHtml(String(item.id))}">Editar</button>
        <button type="button" class="btn btn-danger btn-sm" data-store-delete="${escapeHtml(String(item.id))}">Excluir</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openStoreItemModal(item = null) {
  const modal = document.getElementById('storeItemModal');
  const fb = document.getElementById('storeItemFeedback');
  if (!modal) return;
  fb.textContent = ''; fb.className = 'form-feedback';
  document.getElementById('storeItemId').value = item ? String(item.id || '') : '';
  document.getElementById('storeItemName').value = item ? (item.name || '') : '';
  document.getElementById('storeItemPrice').value = item ? (item.price || '') : '';
  document.getElementById('storeItemDesc').value = item ? (item.description || '') : '';
  document.getElementById('storeItemImage').value = item ? (item.image || '') : '';
  document.getElementById('storeItemCategory').value = item ? (item.category || '') : '';
  document.getElementById('storeItemActive').value = (item && item.active === false) ? 'false' : 'true';

  // populate tab select
  const sel = document.getElementById('storeItemTab');
  const c = getSiteContent();
  const tabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  sel.innerHTML = '<option value="">(sem aba específica)</option>' + tabs.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label || t.id)}</option>`).join('');
  sel.value = item?.tabId || '';

  document.getElementById('storeItemModalTitle').textContent = item ? 'Editar item' : 'Novo item';
  openModal(modal);
  setTimeout(() => document.getElementById('storeItemName').focus(), 50);
}

const addStoreItemBtn = document.getElementById('addStoreItemBtn');
if (addStoreItemBtn) addStoreItemBtn.addEventListener('click', () => openStoreItemModal());
const storeItemModal = document.getElementById('storeItemModal');
if (storeItemModal) {
  document.getElementById('storeItemModalClose').addEventListener('click', () => closeModal(storeItemModal));
  document.getElementById('storeItemCancel').addEventListener('click', () => closeModal(storeItemModal));
}
const storeItemForm = document.getElementById('storeItemForm');
if (storeItemForm) storeItemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('storeItemName').value.trim();
  const fb = document.getElementById('storeItemFeedback');
  if (!name) { fb.textContent = 'Informe o nome do item.'; fb.className = 'form-feedback error'; return; }
  const c = getSiteContent();
  if (!Array.isArray(c.storeItems)) c.storeItems = [];
  const data = {
    name,
    price: document.getElementById('storeItemPrice').value.trim(),
    description: document.getElementById('storeItemDesc').value.trim(),
    image: document.getElementById('storeItemImage').value.trim(),
    category: document.getElementById('storeItemCategory').value.trim(),
    tabId: document.getElementById('storeItemTab').value || '',
    active: document.getElementById('storeItemActive').value !== 'false'
  };
  const id = document.getElementById('storeItemId').value;
  const idx = c.storeItems.findIndex(it => String(it.id) === String(id));
  if (idx !== -1) c.storeItems[idx] = { ...c.storeItems[idx], ...data };
  else c.storeItems.push({ id: uid(), ...data });
  await setSiteContent(c);
  closeModal(storeItemModal);
  renderAll();
  setStoreFeedback('storeItemsFeedback', 'Item salvo.', 'success');
});

const storeItemsTableBody = document.getElementById('storeItemsTableBody');
if (storeItemsTableBody) storeItemsTableBody.addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-store-edit]');
  const del = e.target.closest('[data-store-delete]');
  if (!edit && !del) return;
  const id = edit ? edit.dataset.storeEdit : del.dataset.storeDelete;
  const items = storeItems();
  const item = items.find(it => String(it.id) === String(id));
  if (!item) return;
  if (edit) { openStoreItemModal(item); return; }
  if (!confirm(`Excluir o item "${item.name}"?`)) return;
  const c = getSiteContent();
  c.storeItems = (c.storeItems || []).filter(it => String(it.id) !== String(id));
  await setSiteContent(c);
  renderAll();
  setStoreFeedback('storeItemsFeedback', 'Item excluído.', 'success');
});
// ========== Avaliações ==========
function storeReviews() {
  const c = getSiteContent();
  return Array.isArray(c.reviews) ? c.reviews : [];
}
function setStoreFeedback(id, message, kind) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message || '';
  el.className = 'form-feedback' + (kind ? ' ' + kind : '');
}
function renderAdminReviews() {
  const wrap = document.getElementById('reviewsList');
  const empty = document.getElementById('reviewsEmpty');
  if (!wrap || !empty) return;
  const reviews = storeReviews();
  if (!reviews.length) {
    empty.style.display = 'block';
    wrap.style.display = 'none';
    return;
  }
  empty.style.display = 'none';
  wrap.style.display = 'grid';
  wrap.innerHTML = reviews.map(r => {
    const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));
    return `<div class="content-review">
      <span class="content-review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span>
      <strong>${escapeHtml(r.userName || r.name || 'Cliente')}</strong>
      <p>${escapeHtml(r.text || r.comment || '')}</p>
      <div class="table-actions" style="margin-top:8px;">
        <button type="button" class="btn btn-ghost btn-sm" data-review-edit="${escapeHtml(String(r.id))}">Editar</button>
        <button type="button" class="btn btn-danger btn-sm" data-review-delete="${escapeHtml(String(r.id))}">Excluir</button>
      </div>
    </div>`;
  }).join('');
}

const reviewModal = document.getElementById('reviewModal');
const reviewForm = document.getElementById('reviewForm');
const reviewFeedback = document.getElementById('reviewFeedback');

function openReviewModal(review = null) {
  if (!reviewModal || !reviewForm) return;
  reviewFeedback.textContent = '';
  reviewFeedback.className = 'form-feedback';
  document.getElementById('reviewId').value = review ? String(review.id || '') : '';
  document.getElementById('reviewUser').value = review ? (review.userName || review.name || '') : '';
  document.getElementById('reviewText').value = review ? (review.text || review.comment || '') : '';
  const rating = Math.max(1, Math.min(5, Number(review?.rating) || 5));
  document.getElementById('reviewRating').value = String(rating);
  document.getElementById('reviewModalTitle').textContent = review ? 'Editar avaliação' : 'Nova avaliação';
  openModal(reviewModal);
  setTimeout(() => document.getElementById('reviewUser').focus(), 50);
}

const addReviewBtn = document.getElementById('addReview');
if (addReviewBtn) addReviewBtn.addEventListener('click', () => openReviewModal());
if (reviewModal) {
  document.getElementById('reviewModalClose').addEventListener('click', () => closeModal(reviewModal));
  document.getElementById('reviewCancel').addEventListener('click', () => closeModal(reviewModal));
}
if (reviewForm) reviewForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const userName = document.getElementById('reviewUser').value.trim();
  if (!userName) {
    reviewFeedback.textContent = 'Informe o nome do cliente.';
    reviewFeedback.className = 'form-feedback error';
    return;
  }
  const c = getSiteContent();
  if (!Array.isArray(c.reviews)) c.reviews = [];
  const data = {
    userName,
    text: document.getElementById('reviewText').value.trim(),
    rating: Number(document.getElementById('reviewRating').value) || 5
  };
  const id = document.getElementById('reviewId').value;
  const idx = c.reviews.findIndex(r => String(r.id) === String(id));
  if (idx !== -1) c.reviews[idx] = { ...c.reviews[idx], ...data };
  else c.reviews.push({ id: uid(), ...data });
  await setSiteContent(c);
  closeModal(reviewModal);
  renderAll();
  setStoreFeedback('reviewsFeedback', 'Avaliação salva.', 'success');
});

const reviewsListEl = document.getElementById('reviewsList');
if (reviewsListEl) reviewsListEl.addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-review-edit]');
  const del = e.target.closest('[data-review-delete]');
  if (!edit && !del) return;
  const id = edit ? edit.dataset.reviewEdit : del.dataset.reviewDelete;
  const reviews = storeReviews();
  const review = reviews.find(r => String(r.id) === String(id));
  if (!review) return;
  if (edit) { openReviewModal(review); return; }
  if (!confirm(`Excluir a avaliação de "${review.userName || 'Cliente'}"?`)) return;
  const c = getSiteContent();
  c.reviews = reviews.filter(r => String(r.id) !== String(id));
  await setSiteContent(c);
  renderAll();
  setStoreFeedback('reviewsFeedback', 'Avaliação excluída.', 'success');
});

// ========== Reset all ==========
resetAllBtn.addEventListener('click', async () => {
  if (!confirm('Restaurar TODOS os dados (serviços, pedidos, abas, conteúdo e vídeos)?')) return;
  localStorage.removeItem(SERVICES_KEY);
  localStorage.removeItem(ORDERS_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  if (typeof window.resetSiteContent === 'function') window.resetSiteContent();
  try { await idbDelete(INTRO_VIDEO_DESKTOP_KEY); } catch (e) { /* ignore */ }
  try { await idbDelete(INTRO_VIDEO_MOBILE_KEY); } catch (e) { /* ignore */ }
  renderAll();
  applySiteContentForm();
  await applyIntroForm();
});

// ========== Init ==========
(async function init() {
  // Seed default data on first visit (local mode)
  if (!window.Store?.isReady()) {
    if (localStorage.getItem(SERVICES_KEY) === null) saveJSON(SERVICES_KEY, defaultServices());
    if (localStorage.getItem(ORDERS_KEY) === null) saveJSON(ORDERS_KEY, []);
  }
  if (await isAuthed()) await showDashboard();
  else showLogin();

  // React to supabase auth changes
  if (window.Store && window.Store.isReady()) {
    window.Store.onAuthChange(async (session) => {
      if (session) await showDashboard();
      else showLogin();
    });
  }
})();
