// ========== Storage keys ==========
const SERVICES_KEY = 'site_demo_services_v1';
const ORDERS_KEY = 'site_demo_orders_v1';
function loadJSON(key, fallback) { try { const raw = localStorage.getItem(key); if (!raw) return fallback; return JSON.parse(raw); } catch (e) { return fallback; } }
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function uid() { return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function escapeHtml(str) { return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function setText(id, value) { const el = document.getElementById(id); if (!el) return; if (value === undefined || value === null || value === '') return; el.textContent = value; }

async function loadServices() {
  if (window.Store) { const data = await window.Store.getServices(); return Array.isArray(data) ? data : []; }
  const data = loadJSON(SERVICES_KEY, null);
  if (Array.isArray(data)) return data;
  const seeded = (window.DEFAULT_SERVICES_FALLBACK || defaultServices());
  if (!window.Store || !window.Store.isReady()) saveJSON(SERVICES_KEY, seeded);
  return seeded;
}
function defaultServices() {
  return [
    { id: uid(), name: 'Consultoria', description: 'Analise personalizada para entender sua necessidade e indicar a melhor solucao.', price: 'A partir de R$ 150', tag: 'Popular', icon: '💡' },
    { id: uid(), name: 'Desenvolvimento', description: 'Criacao de solucoes sob medida com foco em qualidade e resultado.', price: 'Sob orcamento', tag: 'Sob medida', icon: '🛠️' },
    { id: uid(), name: 'Manutencao e Suporte', description: 'Acompanhamento continuo, ajustes e suporte para manter tudo funcionando bem.', price: 'Planos mensais', tag: 'Suporte', icon: '🔧' }
  ];
}
window.DEFAULT_SERVICES_FALLBACK = defaultServices();
function loadOrders() { const data = loadJSON(ORDERS_KEY, []); return Array.isArray(data) ? data : []; }
function saveOrders(orders) { saveJSON(ORDERS_KEY, orders); }
async function isAdmin() {
  if (window.Store && window.Store.isReady()) { const session = await window.Store.getSession(); return !!session; }
  try { return localStorage.getItem('site_demo_admin_auth_v1') === '1'; } catch (e) { return false; }
}

// DOM
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const navTabs = document.getElementById('navTabs');
const servicesGrid = document.getElementById('servicesGrid');
const requestFieldsWrap = document.getElementById('requestFields');
const requestForm = document.getElementById('requestForm');
const requestFeedback = document.getElementById('requestFeedback');
const adminNavLink = document.getElementById('adminNavLink');

// Content
function withIds(list) { return Array.isArray(list) ? list.map((x, i) => ({ ...x, id: x.id || ('auto_' + i) })) : list; }
function normalizeContent(c) {
  c = c || {}; c.hero = c.hero || {}; c.hero.stats = withIds(c.hero.stats); c.hero.card = c.hero.card || {};
  c.hero.card.style = { ...(window.CARD_STYLE_DEFAULTS || {}), ...(c.hero.card.style || {}) };
  c.hero.cardChecklist = withIds(c.hero.cardChecklist); c.hero.cardAvatars = withIds(c.hero.cardAvatars);
  c.features = withIds(c.features); c.contact = c.contact || {}; c.contact.channels = withIds(c.contact.channels);
  c.socialLinks = withIds(c.socialLinks); c.footer = c.footer || {}; c.footer.links = withIds(c.footer.links);
  c.requestFields = withIds(c.requestFields); c.adminOrderColumns = withIds(c.adminOrderColumns);
  c.reviews = withIds(c.reviews); c.customTabs = withIds(c.customTabs); c.storeItems = withIds(c.storeItems);
  return c;
}
function getContent() { const c = (typeof window.loadSiteContent === 'function') ? window.loadSiteContent() : (window.DEFAULT_SITE_CONTENT || {}); return normalizeContent(c); }
async function loadContent() { if (window.Store) { try { return normalizeContent(await window.Store.getContent()); } catch (e) { console.warn('Store.getContent falhou, usando localStorage', e); } } return getContent(); }

let _cachedContent = null;
let _cachedServices = [];

async function applyContent() {
  const c = await loadContent(); _cachedContent = c;
  if (c.theme) { if (c.theme.accent) document.documentElement.style.setProperty('--accent', c.theme.accent); if (c.theme.background) document.documentElement.style.setProperty('--bg', c.theme.background); }
  if (c.meta?.title) document.title = c.meta.title;
  const brandName = c.brand?.name || 'Minha Empresa';
  setText('brandName', brandName); setText('footerBrandName', brandName); setText('introBrandText', brandName);
  const mark = (brandName.trim().charAt(0) || 'M').toUpperCase();
  const logoUrl = (c.brand?.logoUrl || '').trim();
  const applyMark = (el) => { if (!el) return; if (logoUrl) { el.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img">`; el.classList.add('has-logo'); } else { el.textContent = mark; el.classList.remove('has-logo'); } };
  applyMark(document.getElementById('brandMark')); applyMark(document.getElementById('footerBrandMark'));
  const introMark = document.getElementById('introBrandInitial'); if (introMark) { if (logoUrl) { introMark.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img">`; } else { introMark.textContent = mark; } }

  setText('heroEyebrow', c.hero?.eyebrow); setText('heroTitlePrefix', c.hero?.titlePrefix); setText('heroHighlight', c.hero?.highlight); setText('heroSubtitle', c.hero?.subtitle);
  const primary = document.getElementById('heroPrimaryBtn'); if (primary && c.hero?.primaryButton) { primary.textContent = c.hero.primaryButton; primary.href = c.hero.primaryButtonUrl || '#solicitar'; }
  const secondary = document.getElementById('heroSecondaryBtn'); if (secondary && c.hero?.secondaryButton) { secondary.textContent = c.hero.secondaryButton; secondary.href = c.hero.secondaryButtonUrl || '#servicos'; }
  const heroBg = c.hero?.backgroundImage || ''; const hero = document.querySelector('.hero');
  if (hero) { hero.style.backgroundImage = heroBg ? `linear-gradient(180deg, rgba(11,18,32,0.35), rgba(11,18,32,0.75)), url('${heroBg}')` : ''; hero.style.backgroundSize = heroBg ? 'cover' : ''; hero.style.backgroundPosition = heroBg ? 'center' : ''; }

  setText('heroCardStatus', c.hero?.card?.status); setText('heroCardTitle', c.hero?.card?.title); setText('heroCardText', c.hero?.card?.text); setText('heroCardFooter', c.hero?.card?.footer);
  applyCardStyle(c.hero?.card?.style || {});
  const statusIcon = (c.hero?.card?.statusIcon || '').trim(); const statusIconWrap = document.getElementById('heroCardStatusIcon'); const statusDot = document.getElementById('heroCardStatusDot');
  if (statusIconWrap) { if (statusIcon) { statusIconWrap.innerHTML = `<img src="${escapeHtml(statusIcon)}" alt="" class="status-icon-img">`; statusIconWrap.hidden = false; if (statusDot) statusDot.style.display = 'none'; } else { statusIconWrap.hidden = true; statusIconWrap.innerHTML = ''; if (statusDot) statusDot.style.display = ''; } }

  const stats = Array.isArray(c.hero?.stats) ? c.hero.stats : [];
  const s1 = stats[0] || {}, s2 = stats[1] || {}, s3 = stats[2] || {};
  setText('stat1Number', s1.number); setText('stat1Label', s1.label); setText('stat2Number', s2.number); setText('stat2Label', s2.label); setText('stat3Number', s3.number); setText('stat3Label', s3.label);

  renderChecklist(c.hero?.cardChecklist); renderAvatars(c.hero?.cardAvatars); renderFeatures(c.features); renderSocial(c.socialLinks); renderContact(c.contact);   renderRequestSection(c.requestSection);
  // services section text
  setText('servicesTitle', c.services?.title);
  setText('servicesSubtitle', c.services?.subtitle);
  const vis = c.visibility || {}; const toggleDisplay = (id, visible) => { const el = document.getElementById(id); if (el) el.style.display = (visible === false) ? 'none' : ''; };
  toggleDisplay('heroCard', vis.heroCard); toggleDisplay('heroStats', vis.stats); toggleDisplay('featuresGrid', vis.features); toggleDisplay('contactCtaCard', vis.contactCta); toggleDisplay('contactSocialLinks', vis.social); toggleDisplay('footerSocialLinks', vis.social); toggleDisplay('footerLinks', vis.footerLinks);
  setText('footerCopyright', c.footer?.copyright); setText('footerNote', c.footer?.note); renderFooterLinks(c.footer?.links);
  renderCustomTabs(c.customTabs || []);
}

function applyCardStyle(style) {
  const card = document.getElementById('heroCard'); if (!card) return;
  const s = { ...(window.CARD_STYLE_DEFAULTS || {}), ...(style || {}) };
  card.style.background = `linear-gradient(180deg, ${s.backgroundStart}, ${s.backgroundEnd})`; card.style.borderColor = s.borderColor;
  const title = document.getElementById('heroCardTitle'); if (title) title.style.color = s.titleColor;
  const text = document.getElementById('heroCardText'); if (text) text.style.color = s.textColor;
  const status = document.getElementById('heroCardStatus'); if (status) { status.style.color = s.statusColor; status.style.background = s.statusBackground; status.style.borderColor = s.statusBorderColor; }
  const dot = document.getElementById('heroCardStatusDot'); if (dot) dot.style.background = s.statusDotColor;
  const footer = document.getElementById('heroCardFooter'); if (footer) footer.style.color = s.footerColor;
  card.style.setProperty('--card-check-color', s.checkColor); card.style.setProperty('--card-check-bg', s.checkBackground);
  card.style.setProperty('--card-check-text', s.checkTextColor); card.style.setProperty('--card-avatar-border', s.avatarBorderColor);
}
function renderChecklist(items) { const list = document.getElementById('heroCardChecklist') || document.getElementById('heroCheckList'); if (!list) return; const arr = Array.isArray(items) ? items : []; list.innerHTML = arr.map(item => `<li><span class="check">✓</span><span>${escapeHtml(item.text || '')}</span></li>`).join(''); }
function renderAvatars(items) { const wrap = document.getElementById('heroCardAvatars') || document.getElementById('heroAvatars'); if (!wrap) return; const arr = Array.isArray(items) ? items : []; wrap.innerHTML = arr.map((a, i) => { const img = (a.image || '').trim(); if (img) return `<span class="avatar has-image" ${i === 0 ? 'style="margin-left:0"' : ''}><img src="${escapeHtml(img)}" alt="${escapeHtml(a.label || 'Avatar')}" class="avatar-img"></span>`; return `<span class="avatar" ${i === 0 ? 'style="margin-left:0"' : ''}>${escapeHtml(a.label || '')}</span>`; }).join(''); }
function renderFeatures(features) { const grid = document.getElementById('featuresGrid'); if (!grid) return; const arr = Array.isArray(features) ? features : []; grid.innerHTML = arr.map(f => `<article class="feature-card"><div class="feature-icon">${escapeHtml(f.icon || '•')}</div><h3>${escapeHtml(f.title || '')}</h3><p>${escapeHtml(f.text || '')}</p></article>`).join(''); }
function renderSocial(links) { const contact = document.getElementById('contactSocialLinks'); const footer = document.getElementById('footerSocialLinks'); const arr = Array.isArray(links) ? links.filter(l => l && (l.label || l.url)) : []; const html = arr.map(l => `<a class="social-link" href="${escapeHtml(l.url || '#')}" target="_blank" rel="noopener">${escapeHtml(l.label || 'Link')}</a>`).join(''); if (contact) contact.innerHTML = html; if (footer) footer.innerHTML = html; }
function renderContact(contact) { const channels = Array.isArray(contact?.channels) ? contact.channels : []; const wrap = document.getElementById('contactChannels') || document.getElementById('contactCards'); if (wrap) { wrap.innerHTML = channels.map(ch => { const val = ch.value || ''; const isLink = /^https?:\/\//i.test(val) || /^mailto:/i.test(val) || /^tel:/i.test(val); const href = isLink ? val : (val.includes('@') ? `mailto:${val}` : (/\d{6,}/.test(val) ? `https://wa.me/${val.replace(/\D/g,'')}` : '#')); const inner = isLink || href !== '#' ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(val)}</a>` : `<span>${escapeHtml(val)}</span>`; return `<div class="contact-channel"><span class="channel-label">${escapeHtml(ch.label || '')}</span>${inner}</div>`; }).join(''); } setText('contactTitle', contact?.title); setText('contactSubtitle', contact?.subtitle || contact?.text); setText('contactCtaTitle', contact?.ctaTitle); setText('contactCtaText', contact?.ctaText); const btn = document.getElementById('contactCtaBtn'); if (btn && contact?.ctaButton) { btn.textContent = contact.ctaButton; btn.href = contact.ctaButtonUrl || '#solicitar'; } }
function renderFooterLinks(links) { const wrap = document.getElementById('footerLinks'); if (!wrap) return; const arr = Array.isArray(links) ? links : []; wrap.innerHTML = arr.map(l => `<a href="${escapeHtml(l.url || '#')}">${escapeHtml(l.label || '')}</a>`).join(''); }
function renderRequestSection(req) {
  if (!req) return;
  setText('requestEyebrow', req.eyebrow);
  setText('requestTitlePrefix', req.titlePrefix);
  setText('requestHighlight', req.highlight);
  setText('requestSubtitle', req.subtitle);
  if (req.title) setText('requestTitle', req.title);
  else {
    const rt = document.getElementById('requestTitle');
    if (rt && (req.titlePrefix || req.highlight)) rt.innerHTML = `${escapeHtml(req.titlePrefix||'')}<span class="highlight">${escapeHtml(req.highlight||'')}</span>`;
  }
}

// Custom tabs
function slugifyTab(name) { return String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'aba'; }
function renderCustomTabs(tabs) {
  const arr = Array.isArray(tabs) ? tabs.filter(t => t && t.enabled !== false && (t.name || '').trim()) : [];
  const existing = navTabs ? Array.from(navTabs.querySelectorAll('[data-dynamic-tab="1"]')) : [];
  existing.forEach(n => n.remove());
  const container = document.getElementById('customTabSections') || document.getElementById('customTabPanels');
  const panelMode = !!document.querySelector('.tab-panel') || (container && container.id === 'customTabPanels');

  if (navTabs) {
    arr.forEach(t => {
      const slug = t.slug || slugifyTab(t.name);
      if (panelMode) {
        const btn = document.createElement('button');
        btn.className = 'nav-tab';
        btn.setAttribute('data-tab', slug);
        btn.setAttribute('data-dynamic-tab', '1');
        btn.textContent = t.name;
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          document.querySelectorAll('.nav-tab[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
          document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + slug));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        navTabs.appendChild(btn);
      } else {
        const a = document.createElement('a');
        a.className = 'nav-link nav-tab-link';
        a.href = `#tab-${escapeHtml(slug)}`;
        a.dataset.tabTarget = t.id;
        a.dataset.dynamicTab = '1';
        a.textContent = t.name;
        navTabs.appendChild(a);
      }
    });
  }

  if (!container) return;
  container.innerHTML = arr.map(t => {
    const slug = t.slug || slugifyTab(t.name);
    const blocks = Array.isArray(t.blocks) ? t.blocks : [];
    const bg = t.backgroundImage ? ` style="--tab-bg:url('${String(t.backgroundImage).replace(/'/g, "\\'")}')"` : '';
    const bgClass = t.backgroundImage ? ' has-bg' : '';
    const inner = `<div class="container"><div class="section-head"><p class="eyebrow">Conteudo</p><h2>${escapeHtml(t.name)}</h2></div><div class="tab-blocks">${blocks.map(b => renderTabBlock(b, t.id)).join('') || '<p class="content-empty">Nenhum bloco nesta aba ainda.</p>'}</div></div>`;
    if (panelMode) {
      return `<section class="tab-panel custom-tab-section${bgClass}" id="tab-${escapeHtml(slug)}" data-tab-id="${escapeHtml(t.id)}" data-tab-panel="1"${bg}>${inner}</section>`;
    }
    return `<section class="section section-alt custom-tab-section${bgClass}" id="tab-${escapeHtml(slug)}" data-tab-id="${escapeHtml(t.id)}"${bg}>${inner}</section>`;
  }).join('');
  bindStoreForms(container);
}
function resolveEmbedUrl(url) { const raw = String(url || '').trim(); if (!raw) return null; const yt = raw.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/); if (yt) return { type: 'youtube', src: `https://www.youtube.com/embed/${yt[1]}` }; const vimeo = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/); if (vimeo) return { type: 'vimeo', src: `https://player.vimeo.com/video/${vimeo[1]}` }; const drive = raw.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/); if (drive) return { type: 'gdrive', src: `https://drive.google.com/file/d/${drive[1]}/preview` }; if (/\.mp4(\?|#|$)/i.test(raw)) return { type: 'video', src: raw }; return { type: 'iframe', src: raw }; }

function renderTabBlock(block, tabId) {
  const b = block || {}; const type = b.type || 'text';
  if (type === 'heading') return `<h3 class="content-heading">${escapeHtml(b.value || '')}</h3>`;
  if (type === 'text') return `<p class="content-text">${escapeHtml(b.value || '').replace(/\n/g,'<br>')}</p>`;
  if (type === 'image') { const url = String(b.url || '').trim(); if (!url) return ''; const cap = b.caption ? `<figcaption class="content-caption">${escapeHtml(b.caption)}</figcaption>` : ''; return `<figure class="content-image-wrap"><img class="content-image" src="${escapeHtml(url)}" alt="${escapeHtml(b.caption || 'Imagem')}" loading="lazy">${cap}</figure>`; }
  if (type === 'gallery') { const urls = Array.isArray(b.urls) ? b.urls : String(b.urls || '').split('\n').map(s=>s.trim()).filter(Boolean); if (!urls.length) return ''; return `<div class="content-gallery">${urls.map(u => `<img src="${escapeHtml(u)}" alt="Imagem" loading="lazy">`).join('')}</div>`; }
  if (type === 'button') { const label = escapeHtml(b.label || 'Saiba mais'); const url = escapeHtml(b.url || '#'); return `<div class="content-button-wrap"><a class="btn-primary" href="${url}" target="_blank" rel="noopener">${label}</a></div>`; }
  if (type === 'video') { const url = String(b.url || '').trim(); if (!url) return ''; const emb = resolveEmbedUrl(url); if (!emb) return ''; if (emb.type === 'video') return `<div class="content-video"><video src="${escapeHtml(emb.src)}" controls playsinline></video></div>`; return `<div class="content-video"><iframe src="${escapeHtml(emb.src)}" title="Video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`; }
  if (type === 'reviews') { const title = b.title ? `<h3 class="content-heading">${escapeHtml(b.title)}</h3>` : ''; const items = Array.isArray(b.items) ? b.items : ((_cachedContent && Array.isArray(_cachedContent.reviews)) ? _cachedContent.reviews : []); if (!items.length) return `${title}<p class="content-empty">Nenhuma avaliacao adicionada ainda.</p>`; return `${title}<div class="content-reviews">${items.map(r => { const rating = Math.max(0, Math.min(5, Number(r.rating) || 0)); const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating); return `<div class="content-review"><span class="content-review-stars">${stars}</span><strong>${escapeHtml(r.userName || r.name || 'Cliente')}</strong><p>${escapeHtml(r.text || r.comment || '')}</p></div>`; }).join('')}</div>`; }
  if (type === 'store') { return renderStoreBlock(b, tabId); }
  if (type === 'products') return ''; // removed old block
  return '';
}

function renderStoreBlock(b, tabId) {
  const title = b.title ? `<h3 class="content-heading">${escapeHtml(b.title)}</h3>` : '';
  const all = (_cachedContent && Array.isArray(_cachedContent.storeItems)) ? _cachedContent.storeItems : [];
  const items = all.filter(it => it && it.active !== false && (!it.tabId || it.tabId === tabId));
  if (!items.length) return `${title}<p class="content-empty">Nenhum item a venda no momento.</p>`;
  const showPrice = b.showPrice !== false;
  return `${title}<div class="store-grid">${items.map(it => {
    const img = it.image ? `<div class="store-item-media"><img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.name || 'Item')}" loading="lazy"></div>` : `<div class="store-item-media store-item-media--empty">🛒</div>`;
    const price = (showPrice && it.price) ? `<div class="store-item-price">${escapeHtml(it.price)}</div>` : '';
    const desc = it.description ? `<p class="store-item-desc">${escapeHtml(it.description)}</p>` : '';
    const cat = it.category ? `<span class="store-item-cat">${escapeHtml(it.category)}</span>` : '';
    const safeId = escapeHtml(String(it.id));
    const safeTab = escapeHtml(String(tabId || ''));
    return `<article class="store-item" data-store-item="${safeId}">
      ${img}
      <div class="store-item-body">
        ${cat}
        <h4 class="store-item-name">${escapeHtml(it.name || 'Item')}</h4>
        ${desc}
        ${price}
        <button type="button" class="btn-primary btn-sm store-buy-btn" data-buy-item="${safeId}" data-buy-tab="${safeTab}">Comprar</button>
        <form class="store-buy-form" id="buy-form-${safeId}" data-item-id="${safeId}" data-tab-id="${safeTab}" hidden>
          <label>Seu nome<input name="customerName" type="text" required placeholder="Seu nome"></label>
          <label>WhatsApp / Telefone<input name="customerPhone" type="text" required placeholder="(00) 00000-0000"></label>
          <label>Observacao (opcional)<textarea name="note" rows="2" placeholder="Tamanho, cor, endereco..."></textarea></label>
          <div class="store-buy-form-actions">
            <button type="button" class="btn-secondary btn-sm" data-cancel-buy="${safeId}">Cancelar</button>
            <button type="submit" class="btn-primary btn-sm">Enviar pedido</button>
          </div>
          <p class="store-buy-feedback" id="buy-feedback-${safeId}" aria-live="polite"></p>
        </form>
      </div>
    </article>`;
  }).join('')}</div>`;
}

function bindStoreForms(container) {
  if (!container) return;
  container.querySelectorAll('[data-buy-item]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-buy-item');
      const form = container.querySelector('#buy-form-' + CSS.escape(id));
      if (!form) return;
      const isHidden = form.hasAttribute('hidden');
      container.querySelectorAll('.store-buy-form').forEach(f => f.setAttribute('hidden', ''));
      if (isHidden) form.removeAttribute('hidden'); else form.setAttribute('hidden', '');
    });
  });
  container.querySelectorAll('[data-cancel-buy]').forEach(btn => {
    btn.addEventListener('click', () => { const id = btn.getAttribute('data-cancel-buy'); const form = container.querySelector('#buy-form-' + CSS.escape(id)); if (form) form.setAttribute('hidden', ''); });
  });
  container.querySelectorAll('.store-buy-form').forEach(form => {
    if (form.dataset.bound === '1') return; form.dataset.bound = '1';
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const itemId = form.getAttribute('data-item-id'); const tabId = form.getAttribute('data-tab-id') || '';
      const feedback = form.querySelector('.store-buy-feedback');
      const fd = new FormData(form);
      const customerName = String(fd.get('customerName') || '').trim();
      const customerPhone = String(fd.get('customerPhone') || '').trim();
      const note = String(fd.get('note') || '').trim();
      if (!customerName || !customerPhone) { if (feedback) { feedback.textContent = 'Preencha nome e telefone.'; feedback.className = 'store-buy-feedback error'; } return; }
      const items = (_cachedContent && Array.isArray(_cachedContent.storeItems)) ? _cachedContent.storeItems : [];
      const item = items.find(x => x && String(x.id) === String(itemId));
      if (!item) { if (feedback) { feedback.textContent = 'Item nao encontrado. Atualize a pagina.'; feedback.className = 'store-buy-feedback error'; } return; }
      const order = { id: uid(), createdAt: new Date().toISOString(), status: 'pendente', type: 'purchase', serviceName: `Compra: ${item.name || 'Item'}`, itemId: item.id, itemName: item.name || '', itemPrice: item.price || '', tabId, tabName: (getTabNameById(tabId) || ''), customerName, customerPhone, customerEmail: '', notes: note, details: { itemId: item.id, itemName: item.name || '', itemPrice: item.price || '', category: item.category || '', note, source: 'tab-store' } };
      const submitBtn = form.querySelector('button[type="submit"]'); if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Enviando...'; }
      try { await createOrder(order); form.reset(); if (feedback) { feedback.textContent = 'Pedido enviado! Vamos te contatar para finalizar.'; feedback.className = 'store-buy-feedback success'; } showToast('Pedido enviado com sucesso!', 'success'); setTimeout(() => { form.setAttribute('hidden',''); if (feedback) { feedback.textContent=''; feedback.className='store-buy-feedback'; } }, 2200); }
      catch (err) { console.error(err); if (feedback) { feedback.textContent = 'Nao foi possivel enviar o pedido. Tente novamente.'; feedback.className = 'store-buy-feedback error'; } showToast('Erro ao enviar pedido.', 'error'); }
      finally { if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Enviar pedido'; } }
    });
  });
}
function getTabNameById(tabId) { const tabs = (_cachedContent && Array.isArray(_cachedContent.customTabs)) ? _cachedContent.customTabs : []; const t = tabs.find(x => x && String(x.id) === String(tabId)); return t ? t.name : ''; }

async function createOrder(order) {
  if (window.Store && typeof window.Store.createOrder === 'function') {
    try { const saved = await window.Store.createOrder(order); const orders = loadOrders(); orders.unshift({ ...order, ...(saved || {}) }); saveOrders(orders); return saved || order; }
    catch (e) { console.warn('Store.createOrder falhou, usando localStorage', e); }
  }
  const orders = loadOrders(); orders.unshift(order); saveOrders(orders); return order;
}

// Services catalog
function renderServices(services) {
  const grid = document.getElementById('servicesGrid'); if (!grid) return;
  const q = (document.getElementById('serviceSearch')?.value || '').trim().toLowerCase();
  const cat = (document.getElementById('serviceCategoryFilter')?.value || 'all');
  let list = Array.isArray(services) ? services.slice() : [];
  if (cat !== 'all') list = list.filter(s => (s.category || s.tag || 'Outros') === cat);
  if (q) list = list.filter(s => (`${s.name||''} ${s.description||''} ${s.category||s.tag||''}`).toLowerCase().includes(q));
  if (!list.length) { grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>Nenhum servico encontrado.</p></div>`; return; }
  grid.innerHTML = list.map(s => {
    const name = escapeHtml(s.name || 'Servico'); const desc = escapeHtml(s.description || ''); const price = escapeHtml(s.price || 'Sob consulta'); const category = escapeHtml(s.category || s.tag || 'Servico'); const icon = escapeHtml(s.icon || '•');
    return `<article class="service-card"><div class="service-card-top"><span class="service-category">${category}</span><span class="service-price">${price}</span></div><div class="service-icon-wrap"><span class="service-icon">${icon}</span></div><h3 class="service-name">${name}</h3><p class="service-desc">${desc}</p><div class="service-card-actions"><button type="button" class="btn-primary btn-sm" data-request-service="${escapeHtml(s.name || '')}">Solicitar</button></div></article>`;
  }).join('');
  grid.querySelectorAll('[data-request-service]').forEach(btn => btn.addEventListener('click', () => { const name = btn.getAttribute('data-request-service') || ''; const select = document.getElementById('requestService'); if (select) { let opt = Array.from(select.options).find(o => o.value === name); if (!opt && name) { opt = document.createElement('option'); opt.value = name; opt.textContent = name; select.appendChild(opt); } select.value = name; } document.getElementById('solicitar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
}
function populateServiceCategoryFilter(services) { const sel = document.getElementById('serviceCategoryFilter'); if (!sel) return; const current = sel.value || 'all'; const cats = Array.from(new Set((services || []).map(s => (s.category || s.tag || '').trim()).filter(Boolean))); sel.innerHTML = `<option value="all">Todas as categorias</option>` + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join(''); if (Array.from(sel.options).some(o => o.value === current)) sel.value = current; }
function populateServiceSelect(services) { const sel = document.getElementById('requestService'); if (!sel) return; const current = sel.value; sel.innerHTML = `<option value="">Selecione um servico...</option>` + (services || []).map(s => `<option value="${escapeHtml(s.name || '')}">${escapeHtml(s.name || 'Servico')}</option>`).join(''); if (current && Array.from(sel.options).some(o => o.value === current)) sel.value = current; }
function renderRequestFields(fields) {
  if (!requestFieldsWrap) return;
  const arr = Array.isArray(fields) ? fields.filter(f => f && f.enabled !== false) : [];
  const defaults = [
    { id:'service', label:'Servico', type:'service', required:true, placeholder:'' },
    { id:'name', label:'Nome', type:'text', required:true, placeholder:'Seu nome' },
    { id:'phone', label:'WhatsApp / Telefone', type:'tel', required:true, placeholder:'(00) 00000-0000' },
    { id:'email', label:'Email', type:'email', required:false, placeholder:'voce@email.com' },
    { id:'notes', label:'Detalhes do pedido', type:'textarea', required:false, placeholder:'Descreva o que voce precisa' }
  ];
  const useList = arr.length ? arr : defaults;
  let html = '';
  useList.forEach(f => {
    const id = String(f.id || f.name || uid());
    const name = escapeHtml(f.name || id);
    const label = escapeHtml(f.label || 'Campo');
    const type = (f.type || 'text');
    const req = f.required ? 'required' : '';
    const ph = escapeHtml(f.placeholder || '');
    const reqMark = f.required ? ' *' : '';
    if (id === 'service' || type === 'service' || (type === 'select' && id === 'service')) {
      html += `<label class="field"><span>${label}${reqMark}</span><select name="service" id="requestService" ${req}><option value="">Selecione um servico...</option></select></label>`;
      return;
    }
    if (type === 'textarea') { html += `<label class="field"><span>${label}${reqMark}</span><textarea name="${name}" rows="4" placeholder="${ph}" ${req}></textarea></label>`; return; }
    if (type === 'select') {
      const options = Array.isArray(f.options) ? f.options : String(f.options || '').split(',').map(s=>s.trim()).filter(Boolean);
      const opts = options.map(o=>'<option value="' + escapeHtml(o) + '">' + escapeHtml(o) + '</option>').join('');
      html += `<label class="field"><span>${label}${reqMark}</span><select name="${name}" ${req}><option value="">Selecione...</option>${opts}</select></label>`;
      return;
    }
    const inputType = ['text','email','tel','number','date'].includes(type) ? type : 'text';
    html += `<label class="field"><span>${label}${reqMark}</span><input type="${inputType}" name="${name}" placeholder="${ph}" ${req}></label>`;
  });
  if (!useList.some(f => f.id === 'service' || f.name === 'service' || f.type === 'service')) {
    html = `<label class="field"><span>Servico *</span><select name="service" id="requestService" required><option value="">Selecione um servico...</option></select></label>` + html;
  }
  requestFieldsWrap.innerHTML = html;
}
async function handleRequestSubmit(e) {
  e.preventDefault();
  if (!requestForm) return;
  const fd = new FormData(requestForm);
  const serviceName = String(fd.get('service') || '').trim();
  const customerName = String(fd.get('name') || fd.get('customerName') || '').trim();
  const customerPhone = String(fd.get('phone') || fd.get('customerPhone') || '').trim();
  const customerEmail = String(fd.get('email') || fd.get('customerEmail') || '').trim();
  const notes = String(fd.get('notes') || fd.get('message') || fd.get('details') || '').trim();
  if (!serviceName || !customerName || !customerPhone) { showRequestFeedback('Preencha os campos obrigatorios (servico, nome e telefone).', 'error'); return; }
  const details = {}; fd.forEach((v, k) => { details[k] = String(v); });
  const order = { id: uid(), createdAt: new Date().toISOString(), status: 'pendente', type: 'service', serviceName, customerName, customerPhone, customerEmail, notes, details };
  const btn = requestForm.querySelector('button[type="submit"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }
  try {
    await createOrder(order);
    requestForm.reset();
    const sel = requestForm.querySelector('select[name="service"]');
    if (sel) sel.value = '';
    showRequestFeedback('Solicitacao enviada com sucesso! Entraremos em contato em breve.', 'success');
    showToast('Solicitacao enviada!', 'success');
  } catch (err) {
    console.error(err);
    showRequestFeedback('Nao foi possivel enviar. Tente novamente.', 'error');
    showToast('Erro ao enviar solicitacao.', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Enviar solicitacao'; }
  }
}
function showRequestFeedback(msg, type) { if (!requestFeedback) return; requestFeedback.textContent = msg; requestFeedback.className = 'form-feedback ' + (type || ''); }

// Toast
function showToast(message, type) {
  let root = document.getElementById('toastRoot'); if (!root) { root = document.createElement('div'); root.id = 'toastRoot'; root.className = 'toast-root'; document.body.appendChild(root); }
  const el = document.createElement('div'); el.className = `toast toast-${type || 'info'}`; el.textContent = message; root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); }, 2600);
}

// Menu / filters / intro / scrollspy
function initMenu() {
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => { const open = mainNav.classList.toggle('open'); menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    mainNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { mainNav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); }));
  }
  // Panel-tab navigation (index.html variant: .nav-tab / .tab-panel)
  const tabBtns = Array.from(document.querySelectorAll('.nav-tab[data-tab]'));
  const panels = Array.from(document.querySelectorAll('.tab-panel'));
  function activateTab(name) {
    if (!name) return;
    tabBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === name));
    panels.forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (tabBtns.length && panels.length) {
    tabBtns.forEach(btn => btn.addEventListener('click', (e) => { e.preventDefault(); activateTab(btn.getAttribute('data-tab')); }));
    document.querySelectorAll('[data-tab-link]').forEach(el => el.addEventListener('click', (e) => {
      const name = el.getAttribute('data-tab-link');
      if (!name) return;
      e.preventDefault();
      activateTab(name);
    }));
    const activeBtn = tabBtns.find(b => b.classList.contains('active')) || tabBtns[0];
    if (activeBtn) activateTab(activeBtn.getAttribute('data-tab'));
    window.__activateTab = activateTab;
  }
}
function initServiceFilters() { const search = document.getElementById('serviceSearch'); const cat = document.getElementById('serviceCategoryFilter'); const rerender = () => renderServices(_cachedServices); if (search) search.addEventListener('input', rerender); if (cat) cat.addEventListener('change', rerender); }
function initIntro() { const overlay = document.getElementById('introOverlay'); const video = document.getElementById('introVideo'); const skip = document.getElementById('introSkip'); if (!overlay) return; const hide = () => { overlay.classList.add('hidden'); setTimeout(() => { overlay.style.display = 'none'; }, 400); }; if (skip) skip.addEventListener('click', hide); if (video) { video.addEventListener('ended', hide); video.addEventListener('error', hide); setTimeout(hide, 4500); } else { setTimeout(hide, 800); } overlay.addEventListener('click', (e) => { if (e.target === overlay) hide(); }); }
function initScrollSpy() {
  if (document.querySelector('.tab-panel')) return; // panel mode uses tab clicks
  const links = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!sections.length) return;
  const onScroll = () => { let current = sections[0]?.id; const y = window.scrollY + 120; sections.forEach(sec => { if (sec.offsetTop <= y) current = sec.id; }); links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current)); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

async function init() {
  initIntro(); initMenu(); initServiceFilters();
  if (requestForm) requestForm.addEventListener('submit', handleRequestSubmit);
  await applyContent();
  _cachedServices = await loadServices();
  populateServiceCategoryFilter(_cachedServices);
  populateServiceSelect(_cachedServices);
  renderServices(_cachedServices);
  renderRequestFields((_cachedContent && _cachedContent.requestFields) || []);
  populateServiceSelect(_cachedServices); // repopulate after fields render
  initScrollSpy();
  if (adminNavLink) { const ok = await isAdmin(); adminNavLink.style.display = ok ? '' : 'none'; }
}
document.addEventListener('DOMContentLoaded', init);
