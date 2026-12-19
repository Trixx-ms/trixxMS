// ========== Admin panel ==========
const SERVICES_KEY = 'site_demo_services_v1';
const ORDERS_KEY = 'site_demo_orders_v1';
const SETTINGS_KEY = 'site_demo_settings_v1';
const AUTH_KEY = 'site_demo_admin_auth_v1';
const CART_KEY = 'site_demo_cart_v1';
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
let _cache = { orders: [], services: [], content: null, settings: null, cart: [] };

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
async function refreshCart() {
  if (window.Store && window.Store.isReady()) { _cache.cart = await window.Store.getCart(); return _cache.cart; }
  const data = loadJSON(CART_KEY, []);
  _cache.cart = Array.isArray(data) ? data : [];
  return _cache.cart;
}
async function refreshAll() {
  await Promise.all([refreshOrders(), refreshServices(), refreshContent(), refreshSettings(), refreshCart()]);
}

function getOrdersSync() { return (window.Store && window.Store.isReady()) ? (_cache.orders || []) : (loadJSON(ORDERS_KEY, []) || []); }
function getServicesSync() { return (window.Store && window.Store.isReady()) ? (_cache.services || []) : (loadJSON(SERVICES_KEY, null) || []); }
function getCartSync() { return (window.Store && window.Store.isReady()) ? (_cache.cart || []) : (loadJSON(CART_KEY, []) || []); }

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

const tabsTableBody = document.getElementById('tabsTableBody');
const tabsEmpty = document.getElementById('tabsEmpty');
const addTabBtn = document.getElementById('addTabBtn');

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

const tabModal = document.getElementById('tabModal');
const tabModalClose = document.getElementById('tabModalClose');
const tabCancel = document.getElementById('tabCancel');
const tabForm = document.getElementById('tabForm');
const tabFeedback = document.getElementById('tabFeedback');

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
  applyMarketplaceForm();
  applyIntroForm().catch(() => {});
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
  renderBlocks();
  renderAdminCart();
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
  tabsEmpty.style.display = tabs.length ? 'none' : 'block';

  tabsTableBody.innerHTML = tabs.map(t => {
    const blocks = Array.isArray(t.blocks) ? t.blocks : [];
    const summary = blocks.length
      ? blocks.map(b => ({text:'texto',heading:'título',image:'foto',video:'vídeo',button:'botão',gallery:'galeria'}[b.type] || b.type)).join(', ')
      : (t.content ? 'texto' : '(sem conteúdo)');
    return `
    <tr>
      <td><p class="cell-title">${escapeHtml(t.label)}</p><p class="cell-sub">${escapeHtml(t.id)}</p></td>
      <td><p class="cell-sub cell-limit">${escapeHtml(summary)}</p></td>
      <td style="max-width:180px;">
        <div style="font-size:12px;color:var(--text-dim);">${escapeHtml(t.backgroundImage ? 'Fundo configurado' : 'Sem fundo')}</div>
        <div style="margin-top:4px;">
          <button class="btn btn-ghost btn-sm" style="font-size:11px;padding:2px 6px;" data-tab-action="bg-set" data-id="${escapeHtml(t.id)}" data-bg="${escapeHtml(t.backgroundImage || '')}">Definir</button>
          <button class="btn btn-ghost btn-sm" style="font-size:11px;padding:2px 6px;" data-tab-action="bg-clear" data-id="${escapeHtml(t.id)}">Limpar</button>
        </div>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-sm" data-tab-action="edit" data-id="${escapeHtml(t.id)}">Editar</button>
          <button class="btn btn-danger btn-sm" data-tab-action="delete" data-id="${escapeHtml(t.id)}">Excluir</button>
        </div>
      </td>
    </tr>
  `;
  }).join('');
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

// ========== Tabs modal (block editor) ==========
let currentTabBlocks = [];

function normalizeTabBlocksForEditor(tab) {
  if (Array.isArray(tab?.blocks) && tab.blocks.length) return tab.blocks.map(b => ({ ...b }));
  const text = String(tab?.content || '').trim();
  return text ? [{ type: 'text', value: text }] : [];
}

function tabBlockLabel(type) {
  return ({ text: 'Texto', heading: 'Título', image: 'Foto', video: 'Vídeo', button: 'Botão', gallery: 'Galeria', products: 'Loja (antiga)', reviews: 'Avaliações' })[type] || type;
}

function renderTabBlocksEditor() {
  const wrap = document.getElementById('tabBlocksList');
  if (!wrap) return;
  if (!currentTabBlocks.length) {
    wrap.innerHTML = '<p class="table-empty" style="padding:10px 0;">Nenhum bloco ainda. Clique em “+ Texto”, “+ Foto” ou “+ Vídeo”.</p>';
    return;
  }
  wrap.innerHTML = currentTabBlocks.map((block, idx) => {
    const type = block.type || 'text';
    let fields = '';
    if (type === 'text') {
      fields = `<label class="field"><span>Texto</span><textarea data-tb="${idx}" data-tbf="value" rows="4" placeholder="Escreva o texto...">${escapeHtml(block.value || '')}</textarea></label>`;
    } else if (type === 'heading') {
      fields = `<label class="field"><span>Título</span><input type="text" data-tb="${idx}" data-tbf="value" value="${escapeHtml(block.value || '')}" placeholder="Título da seção"></label>`;
    } else if (type === 'image') {
      fields = `
        <label class="field"><span>URL da imagem</span><input type="text" data-tb="${idx}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>
        <label class="field"><span>Legenda (opcional)</span><input type="text" data-tb="${idx}" data-tbf="caption" value="${escapeHtml(block.caption || '')}" placeholder="Descrição da foto"></label>
        <label class="field"><span>Ou enviar foto</span><input type="file" accept="image/*" data-tb-file="${idx}"></label>`;
    } else if (type === 'video') {
      fields = `
        <label class="field"><span>URL do vídeo (mp4 ou YouTube/Vimeo)</span><input type="text" data-tb="${idx}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>
        <label class="field"><span>Ou enviar vídeo</span><input type="file" accept="video/*" data-tb-vfile="${idx}"></label>`;
    } else if (type === 'button') {
      fields = `
        <div class="editor-grid">
          <label class="field"><span>Texto do botão</span><input type="text" data-tb="${idx}" data-tbf="label" value="${escapeHtml(block.label || '')}" placeholder="Ex: Fale conosco"></label>
          <label class="field"><span>Link</span><input type="text" data-tb="${idx}" data-tbf="url" value="${escapeHtml(block.url || '')}" placeholder="https://..."></label>
        </div>`;
    } else if (type === 'gallery') {
      const val = Array.isArray(block.urls) ? block.urls.join('\n') : (block.urls || '');
      fields = `<label class="field"><span>URLs das imagens (uma por linha)</span><textarea data-tb="${idx}" data-tbf="urls" rows="4" placeholder="https://foto1.jpg\nhttps://foto2.jpg">${escapeHtml(val)}</textarea></label>`;
    } else if (type === 'products') {
      fields = `<p class="form-note">Este bloco antigo não é mais configurável. Os produtos agora ficam na aba <strong>Marketplace</strong>. Remova este bloco da aba e use a vitrine do marketplace.</p>`;
    } else if (type === 'reviews') {
      fields = `
        <label class="field"><span>Título da seção (opcional)</span><input type="text" data-tb="${idx}" data-tbf="title" value="${escapeHtml(block.title || '')}" placeholder="Ex: Avaliações dos clientes"></label>
        <p class="form-note" style="margin-top:8px;">As avaliações exibidas vêm da seção <strong>Avaliações</strong> do painel.</p>`;
    }
    return `
      <div class="tab-block-item">
        <div class="tab-block-item-head">
          <span class="tab-block-type">${tabBlockLabel(type)}</span>
          <div class="tab-block-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-tb-move="up" data-idx="${idx}">▲</button>
            <button type="button" class="btn btn-ghost btn-sm" data-tb-move="down" data-idx="${idx}">▼</button>
            <button type="button" class="btn btn-danger btn-sm" data-tb-remove="${idx}">Remover</button>
          </div>
        </div>
        ${fields}
      </div>`;
  }).join('');
}

function collectTabBlocksFromDom() {
  document.querySelectorAll('[data-tb][data-tbf]').forEach(el => {
    const idx = Number(el.dataset.tb);
    const key = el.dataset.tbf;
    if (!currentTabBlocks[idx]) return;
    currentTabBlocks[idx][key] = el.value;
  });
}

document.getElementById('tabBlocksList').addEventListener('input', async (e) => {
  const el = e.target.closest('[data-tb][data-tbf]');
  if (!el) return;
  const idx = Number(el.dataset.tb);
  const key = el.dataset.tbf;
  if (currentTabBlocks[idx]) currentTabBlocks[idx][key] = el.value;
});

document.getElementById('tabBlocksList').addEventListener('click', async (e) => {
  const remove = e.target.closest('[data-tb-remove]');
  const move = e.target.closest('[data-tb-move]');
  if (remove) {
    collectTabBlocksFromDom();
    currentTabBlocks.splice(Number(remove.dataset.tbRemove), 1);
    renderTabBlocksEditor();
    return;
  }
  if (move) {
    collectTabBlocksFromDom();
    const idx = Number(move.dataset.idx);
    const target = move.dataset.tbMove === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= currentTabBlocks.length) return;
    [currentTabBlocks[idx], currentTabBlocks[target]] = [currentTabBlocks[target], currentTabBlocks[idx]];
    renderTabBlocksEditor();
  }
});

document.getElementById('tabBlocksList').addEventListener('change', async (e) => {
  const imgInput = e.target.closest('[data-tb-file]');
  const vidInput = e.target.closest('[data-tb-vfile]');
  const field = e.target.closest('[data-tb][data-tbf]');
  if (field) {
    const idx = Number(field.dataset.tb);
    const key = field.dataset.tbf;
    if (currentTabBlocks[idx]) currentTabBlocks[idx][key] = field.value;
  }
  if (imgInput) {
    const idx = Number(imgInput.dataset.tbFile);
    const file = imgInput.files?.[0];
    if (!file || !currentTabBlocks[idx]) return;
    const reader = new FileReader();
    reader.onload = () => { currentTabBlocks[idx].url = String(reader.result || ''); renderTabBlocksEditor(); };
    reader.readAsDataURL(file);
  }
  if (vidInput) {
    const idx = Number(vidInput.dataset.tbVfile);
    const file = vidInput.files?.[0];
    if (!file || !currentTabBlocks[idx]) return;
    // For video, use object URL isn't persistent; store as dataURL only for small files, else warn
    if (file.size > 2.5 * 1024 * 1024) {
      tabFeedback.textContent = 'Vídeo muito grande para salvar no navegador. Use uma URL (YouTube/MP4).';
      tabFeedback.className = 'form-feedback error';
      vidInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { currentTabBlocks[idx].url = String(reader.result || ''); renderTabBlocksEditor(); };
    reader.readAsDataURL(file);
  }
});

document.querySelectorAll('[data-add-tab-block]').forEach(btn => {
  btn.addEventListener('click', async () => {
    collectTabBlocksFromDom();
    const type = btn.dataset.addTabBlock;
    const block = { type };
    if (type === 'text' || type === 'heading') block.value = '';
    if (type === 'image') { block.url = ''; block.caption = ''; }
    if (type === 'video') block.url = '';
    if (type === 'button') { block.label = ''; block.url = ''; }
    if (type === 'gallery') block.urls = '';
    if (type === 'reviews') { block.title = ''; }
    currentTabBlocks.push(block);
    renderTabBlocksEditor();
  });
});

function openTabModal(tab = null) {
  tabFeedback.textContent = '';
  tabFeedback.className = 'form-feedback';
  document.getElementById('tabId').value = tab ? tab.id : '';
  document.getElementById('tabLabel').value = tab ? tab.label : '';
  document.getElementById('tabBackground').value = tab ? (tab.backgroundImage || '') : '';
  document.getElementById('tabModalTitle').textContent = tab ? 'Editar aba' : 'Nova aba';
  currentTabBlocks = normalizeTabBlocksForEditor(tab);
  renderTabBlocksEditor();
  openModal(tabModal);
  setTimeout(() => document.getElementById('tabLabel').focus(), 50);
}

addTabBtn.addEventListener('click', () => openTabModal());
tabModalClose.addEventListener('click', () => closeModal(tabModal));
tabCancel.addEventListener('click', () => closeModal(tabModal));

tabForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  collectTabBlocksFromDom();
  const id = document.getElementById('tabId').value;
  const label = document.getElementById('tabLabel').value.trim();
  const background = document.getElementById('tabBackground').value.trim() || '';
  if (!label) {
    tabFeedback.textContent = 'Informe o nome da aba.';
    tabFeedback.className = 'form-feedback error';
    return;
  }

  // normalize blocks
  const blocks = currentTabBlocks.map(b => {
    const out = { type: b.type || 'text' };
    if (out.type === 'text' || out.type === 'heading') out.value = String(b.value || '').trim();
    if (out.type === 'image') { out.url = String(b.url || '').trim(); out.caption = String(b.caption || '').trim(); }
    if (out.type === 'video') out.url = String(b.url || '').trim();
    if (out.type === 'button') { out.label = String(b.label || '').trim(); out.url = String(b.url || '').trim(); }
    if (out.type === 'gallery') {
      out.urls = Array.isArray(b.urls) ? b.urls : String(b.urls || '').split('\n').map(s => s.trim()).filter(Boolean);
    }
    return out;
  }).filter(b => {
    if (b.type === 'text' || b.type === 'heading') return !!b.value;
    if (b.type === 'image' || b.type === 'video') return !!b.url;
    if (b.type === 'button') return !!b.label || !!b.url;
    if (b.type === 'gallery') return Array.isArray(b.urls) && b.urls.length;
    return false;
  });

  const c = getSiteContent();
  if (!Array.isArray(c.customTabs)) c.customTabs = [];
  const payload = { label, content: '', blocks, backgroundImage: background };
  if (id) {
    const idx = c.customTabs.findIndex(t => t.id === id);
    if (idx !== -1) c.customTabs[idx] = { ...c.customTabs[idx], ...payload };
  } else {
    c.customTabs.push({ id: 'custom_' + uid().slice(4), ...payload });
  }
  setSiteContent(c);
  closeModal(tabModal);
  renderAll();
  applySiteContentForm();
});

tabsTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-tab-action]');
  if (!btn) return;
  const c = getSiteContent();
  const tabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  const tab = tabs.find(t => t.id === btn.dataset.id);
  if (!tab) return;

  if (btn.dataset.tabAction === 'edit') {
    openTabModal(tab);
  } else if (btn.dataset.tabAction === 'delete') {
    if (!confirm(`Excluir a aba "${tab.label}"?`)) return;
    c.customTabs = tabs.filter(t => t.id !== tab.id);
    setSiteContent(c);
    renderAll();
    applySiteContentForm();
  } else if (btn.dataset.tabAction === 'bg-set') {
    const url = prompt('Digite a URL da imagem de fundo:');
    if (url !== null) {
      tab.backgroundImage = url.trim() || '';
      setSiteContent(c);
      renderAll();
      applySiteContentForm();
    }
  } else if (btn.dataset.tabAction === 'bg-clear') {
    tab.backgroundImage = '';
    setSiteContent(c);
    renderAll();
    applySiteContentForm();
  }
});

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
[orderModal, serviceModal, tabModal, document.getElementById('reviewModal')].forEach(el => {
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
  products: {
    title: 'Produto',
    table: 'productsTableBody', empty: 'productsEmpty',
    get: c => Array.isArray(c.products) ? c.products : [],
    set: (c, arr) => { c.products = arr; },
    defaults: { name: '', price: '', description: '', icon: '📦', image: '', category: 'Serviços', stock: '', sku: '', active: true },
    fields: [
      { key: 'name', label: 'Nome *', placeholder: 'Ex: Plano Básico' },
      { key: 'price', label: 'Preço', placeholder: 'Ex: R$ 49,90' },
      { key: 'category', label: 'Categoria', placeholder: 'Ex: Serviços' },
      { key: 'description', label: 'Descrição', type: 'textarea', placeholder: 'Descreva o produto' },
      { key: 'image', label: 'Imagem (URL)', type: 'image', placeholder: 'https://...png (opcional)' },
      { key: 'active', label: 'Ativo na vitrine', type: 'check' }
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
  c.marketplace = {
    enabled: true, title: 'Marketplace', subtitle: '', description: '',
    bannerImage: '', currency: 'R$', whatsapp: '',
    categories: ['Todos', 'Serviços', 'Digitais'],
    ...(c.marketplace || {})
  };
  c.products = withIds(c.products).map(p => ({
    icon: '📦', image: '', category: 'Serviços', stock: '', sku: '', active: true, ...p
  }));
  c.reviews = withIds(c.reviews);
  c.customTabs = withIds(c.customTabs);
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
    footerLinks: !!(sc.visFooterLinks && sc.visFooterLinks.checked),
    products: c.visibility?.products !== false
  };
  c.footer.copyright = getVal(sc.footerCopyright).trim();
  c.footer.note = getVal(sc.footerNote).trim();

  // Produtos e avaliações são gerenciados pelos blocos/modal próprios e já
  // estão em "c" (capturado de getSiteContent). Não reconstruir a partir da
  // tabela: isso apagava id, descrição e imagem e quebrava carrinho/avaliações.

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

// ========== Marketplace (configuração da loja) ==========
const mpForm = document.getElementById('mpSettingsForm');
const mpFields = {
  enabled: document.getElementById('mpEnabled'),
  title: document.getElementById('mpTitle'),
  subtitle: document.getElementById('mpSubtitle'),
  description: document.getElementById('mpDescription'),
  currency: document.getElementById('mpCurrency'),
  whatsapp: document.getElementById('mpWhatsapp'),
  banner: document.getElementById('mpBanner'),
  categories: document.getElementById('mpCategories')
};

function applyMarketplaceForm() {
  if (!mpForm) return;
  const mp = getSiteContent().marketplace || {};
  if (mpFields.enabled) mpFields.enabled.checked = mp.enabled !== false;
  const set = (el, value) => { if (el) el.value = value ?? ''; };
  set(mpFields.title, mp.title);
  set(mpFields.subtitle, mp.subtitle);
  set(mpFields.description, mp.description);
  set(mpFields.currency, mp.currency);
  set(mpFields.whatsapp, mp.whatsapp);
  set(mpFields.banner, mp.bannerImage);
  set(mpFields.categories, Array.isArray(mp.categories) ? mp.categories.join('\n') : '');
}
if (mpForm) mpForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const c = getSiteContent();
  c.marketplace = {
    ...(c.marketplace || {}),
    enabled: !!(mpFields.enabled && mpFields.enabled.checked),
    title: (mpFields.title?.value || '').trim() || 'Marketplace',
    subtitle: (mpFields.subtitle?.value || '').trim(),
    description: (mpFields.description?.value || '').trim(),
    currency: (mpFields.currency?.value || '').trim() || 'R$',
    whatsapp: (mpFields.whatsapp?.value || '').trim(),
    bannerImage: (mpFields.banner?.value || '').trim(),
    categories: (mpFields.categories?.value || '').split('\n').map(s => s.trim()).filter(Boolean)
  };
  if (!c.marketplace.categories.length) c.marketplace.categories = ['Todos'];
  await setSiteContent(c);
  renderAll();
  setStoreFeedback('mpFeedback', 'Marketplace salvo. Atualize a página do site para ver as mudanças.', 'success');
});

// Menu lateral: apenas navega entre as seções do painel.
document.querySelectorAll('.admin-side-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-side-item').forEach(b => b.classList.toggle('active', b === btn));
    const target = document.getElementById(btn.dataset.section);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ========== Carrinho e avaliações ==========
function parsePrice(value) {
  const n = parseFloat(String(value ?? '').replace(/[^0-9,.-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
function storeProducts() {
  const c = getSiteContent();
  return Array.isArray(c.products) ? c.products : [];
}
function storeReviews() {
  const c = getSiteContent();
  return Array.isArray(c.reviews) ? c.reviews : [];
}
function adminCurrency() {
  return String(getSiteContent().marketplace?.currency || 'R$').trim() || 'R$';
}
function setStoreFeedback(id, message, kind) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message || '';
  el.className = 'form-feedback' + (kind ? ' ' + kind : '');
}

function renderAdminCart() {
  const empty = document.getElementById('cartEmpty');
  const items = document.getElementById('cartItems');
  const footer = document.getElementById('cartFooter');
  const totalEl = document.getElementById('cartTotal');
  if (!empty || !items || !footer) return;
  const cart = getCartSync();
  if (!cart.length) {
    empty.style.display = 'block';
    items.style.display = 'none';
    footer.style.display = 'none';
    return;
  }
  empty.style.display = 'none';
  items.style.display = 'grid';
  footer.style.display = 'flex';
  const products = storeProducts();
  let total = 0;
  items.innerHTML = cart.map(item => {
    const product = products.find(p => String(p.id) === String(item.productId));
    const qty = Math.max(1, Number(item.quantity) || 1);
    const line = parsePrice(product?.price) * qty;
    total += line;
    return `<div class="cart-item">
      <span class="cart-item-name">${escapeHtml(product?.name || item.productName || 'Produto')}</span>
      <span class="cart-item-qty">Qtd: ${qty}</span>
      <span class="cart-item-price">${adminCurrency()} ${line.toFixed(2)}</span>
      <button type="button" class="btn btn-ghost btn-sm" data-cart-remove="${escapeHtml(String(item.productId || ''))}" data-cart-item="${escapeHtml(String(item.id || ''))}">Remover</button>
    </div>`;
  }).join('');
  if (totalEl) totalEl.textContent = `${adminCurrency()} ${total.toFixed(2)}`;
}

function cartSnapshot() {
  const products = storeProducts();
  let total = 0;
  const items = getCartSync().map(item => {
    const product = products.find(p => String(p.id) === String(item.productId));
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const price = parsePrice(product?.price) * quantity;
    total += price;
    return {
      productId: item.productId,
      name: product?.name || item.productName || 'Produto',
      price: product?.price || '',
      priceTotal: price,
      quantity
    };
  });
  return { items, total };
}

async function clearCartItems() {
  if (window.Store && window.Store.isReady()) {
    if (typeof window.Store.clearCart === 'function') await window.Store.clearCart();
    else for (const item of getCartSync()) await window.Store.removeFromCart(item.productId);
  } else {
    saveJSON(CART_KEY, []);
  }
  await refreshCart();
  renderAll();
}

const cartItemsEl = document.getElementById('cartItems');
if (cartItemsEl) {
  cartItemsEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-cart-remove]');
    if (!btn) return;
    const productId = btn.dataset.cartRemove;
    if (window.Store && window.Store.isReady()) {
      await window.Store.removeFromCart(productId);
    } else {
      saveJSON(CART_KEY, getCartSync().filter(i => String(i.productId) !== String(productId)));
    }
    await refreshCart();
    renderAll();
    setStoreFeedback('cartFeedback', 'Item removido do carrinho.', 'success');
  });
}
const cartClearBtn = document.getElementById('cartClear');
if (cartClearBtn) cartClearBtn.addEventListener('click', async () => {
  if (!getCartSync().length) return;
  if (!confirm('Esvaziar todo o carrinho?')) return;
  await clearCartItems();
  setStoreFeedback('cartFeedback', 'Carrinho esvaziado.', 'success');
});
const cartCheckoutBtn = document.getElementById('cartCheckout');
if (cartCheckoutBtn) cartCheckoutBtn.addEventListener('click', async () => {
  const { items, total } = cartSnapshot();
  if (!items.length) { setStoreFeedback('cartFeedback', 'Carrinho vazio.', 'error'); return; }
  if (!confirm(`Finalizar compra de ${items.length} item(ns), total ${adminCurrency()} ${total.toFixed(2)}?`)) return;
  if (window.Store && window.Store.isReady()) {
    await window.Store.createOrder({ items, total, origin: 'carrinho' });
    await clearCartItems();
    await refreshOrders();
  } else {
    const orders = loadJSON(ORDERS_KEY, []) || [];
    orders.unshift({
      id: 'PED-' + new Date().getFullYear() + '-' + String(Math.floor(Math.random() * 9000) + 1000),
      items, total, origin: 'carrinho', status: 'pendente', createdAt: new Date().toISOString()
    });
    saveJSON(ORDERS_KEY, orders);
    saveJSON(CART_KEY, []);
    await refreshCart();
  }
  renderAll();
  setStoreFeedback('cartFeedback', 'Pedido registrado na lista de pedidos.', 'success');
});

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
  const products = storeProducts();
  wrap.innerHTML = reviews.map(r => {
    const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));
    const product = products.find(p => String(p.id) === String(r.productId));
    return `<div class="content-review">
      <span class="content-review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span>
      <strong>${escapeHtml(r.userName || r.name || 'Cliente')}</strong>
      ${product ? `<p class="cell-sub">Produto: ${escapeHtml(product.name)}</p>` : ''}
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
  const productSel = document.getElementById('reviewProduct');
  productSel.innerHTML = '<option value="">Nenhum produto específico</option>' + storeProducts().map(p =>
    `<option value="${escapeHtml(String(p.id))}" ${review && String(review.productId) === String(p.id) ? 'selected' : ''}>${escapeHtml(p.name || 'Produto')}</option>`
  ).join('');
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
    rating: Number(document.getElementById('reviewRating').value) || 5,
    productId: document.getElementById('reviewProduct').value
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
  localStorage.removeItem(CART_KEY);
  if (window.Store && window.Store.isReady() && typeof window.Store.clearCart === 'function') await window.Store.clearCart();
  if (typeof window.resetSiteContent === 'function') window.resetSiteContent();
  try { await idbDelete(INTRO_VIDEO_DESKTOP_KEY); } catch (e) { /* ignore */ }
  try { await idbDelete(INTRO_VIDEO_MOBILE_KEY); } catch (e) { /* ignore */ }
  await refreshCart();
  renderAll();
  applySiteContentForm();
  applyMarketplaceForm();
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
