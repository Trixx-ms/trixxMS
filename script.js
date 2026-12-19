// ========== Storage keys ==========
const SERVICES_KEY = 'site_demo_services_v1';
const ORDERS_KEY = 'site_demo_orders_v1';
const SETTINGS_KEY = 'site_demo_settings_v1';
const AUTH_KEY = 'site_demo_admin_auth_v1';

// ========== Defaults ==========
const DEFAULT_SERVICES = [
  { id: uid(), name: 'Consultoria', description: 'Análise personalizada para entender sua necessidade e indicar a melhor solução.', price: 'A partir de R$ 150', tag: 'Popular', icon: '💡' },
  { id: uid(), name: 'Desenvolvimento', description: 'Criação de soluções sob medida com foco em qualidade e resultado.', price: 'Sob orçamento', tag: 'Sob medida', icon: '🛠️' },
  { id: uid(), name: 'Manutenção e Suporte', description: 'Acompanhamento contínuo, ajustes e suporte para manter tudo funcionando bem.', price: 'Planos mensais', tag: 'Suporte', icon: '🔧' }
];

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
  } catch (e) {
    return fallback;
  }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function loadServices() {
  if (window.Store) {
    const data = await window.Store.getServices();
    if (Array.isArray(data) && data.length) return data;
    // No modo Firebase, mostrar padrões em memória (sem gravar) se ainda não houver cadastro.
    const seeded = DEFAULT_SERVICES.map(s => ({ ...s }));
    if (!window.Store.isReady()) await window.Store.saveServices(seeded);
    return seeded;
  }
  const data = loadJSON(SERVICES_KEY, null);
  if (Array.isArray(data)) return data;
  const seeded = DEFAULT_SERVICES.map(s => ({ ...s }));
  saveJSON(SERVICES_KEY, seeded);
  return seeded;
}

function loadOrders() {
  const data = loadJSON(ORDERS_KEY, []);
  return Array.isArray(data) ? data : [];
}
function saveOrders(orders) { saveJSON(ORDERS_KEY, orders); }

async function isAuthed() {
  if (window.Store && window.Store.isReady()) {
    const session = await window.Store.getSession();
    return !!session;
  }
  return localStorage.getItem(AUTH_KEY) === '1';
}

// ========== DOM ==========
const navTabs = document.getElementById('navTabs');
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const servicesGrid = document.getElementById('servicesGrid');
const requestFieldsWrap = document.getElementById('requestFields');
const requestForm = document.getElementById('requestForm');
const requestFeedback = document.getElementById('requestFeedback');
const adminNavLink = document.getElementById('adminNavLink');

// ========== Content ==========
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
  return c;
}

function getContent() {
  const c = (typeof window.loadSiteContent === 'function') ? window.loadSiteContent() : (window.DEFAULT_SITE_CONTENT || {});
  return normalizeContent(c);
}

async function loadContent() {
  if (window.Store) {
    try { return normalizeContent(await window.Store.getContent()); } catch (e) { console.error(e); }
  }
  return getContent();
}

async function applyContent() {
  const c = await loadContent();
  _cachedContent = c;

  // Theme
  if (c.theme) {
    if (c.theme.accent) document.documentElement.style.setProperty('--accent', c.theme.accent);
    if (c.theme.background) document.documentElement.style.setProperty('--bg', c.theme.background);
  }

  // Meta / brand
  if (c.meta?.title) document.title = c.meta.title;
  const brandName = c.brand?.name || 'Minha Empresa';
  const nameEl = document.getElementById('brandName');
  const footerNameEl = document.getElementById('footerBrandName');
  const introBrand = document.getElementById('introBrandText');
  if (nameEl) nameEl.textContent = brandName;
  if (footerNameEl) footerNameEl.textContent = brandName;
  if (introBrand) introBrand.textContent = brandName;

  const mark = (brandName.trim().charAt(0) || 'M').toUpperCase();
  const logoUrl = (c.brand?.logoUrl || '').trim();
  const brandMark = document.getElementById('brandMark');
  const footerMark = document.getElementById('footerBrandMark');
  const introMark = document.getElementById('introBrandInitial');
  const applyMark = (el) => {
    if (!el) return;
    if (logoUrl) {
      el.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img">`;
      el.classList.add('has-logo');
    } else {
      el.textContent = mark;
      el.classList.remove('has-logo');
    }
  };
  applyMark(brandMark);
  applyMark(footerMark);
  applyMark(introMark);

  const taglineEl = document.getElementById('footerTagline');
  if (taglineEl) taglineEl.textContent = c.brand?.tagline || '';

  // Hero
  const setText = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined && val !== null) el.textContent = val; };
  setText('heroEyebrow', c.hero?.eyebrow);
  setText('heroSubtitle', c.hero?.subtitle);
  setText('heroTitlePrefix', c.hero?.titlePrefix);
  setText('heroHighlight', c.hero?.highlight);
  setText('heroCardStatus', c.hero?.card?.status);
  applyCardStyle(c.hero?.card?.style);
  renderHeroStatusIcon(c.hero?.card?.statusIcon);
  setText('heroCardTitle', c.hero?.card?.title);
  setText('heroCardText', c.hero?.card?.text);
  setText('heroCardFooter', c.hero?.card?.footer);
  renderHeroChecklist(c.hero?.cardChecklist);
  renderHeroAvatars(c.hero?.cardAvatars);

  const heroSection = document.getElementById('inicio');
  const heroBgImage = (c.hero?.backgroundImage || '').trim();
  if (heroSection) {
    if (heroBgImage) {
      heroSection.style.setProperty('--hero-bg-image', `url("${heroBgImage.replace(/"/g, '\\"')}")`);
      heroSection.classList.add('has-bg-image');
    } else {
      heroSection.style.removeProperty('--hero-bg-image');
      heroSection.classList.remove('has-bg-image');
    }
  }

  const primaryBtn = document.getElementById('heroPrimaryBtn');
  if (primaryBtn) {
    primaryBtn.textContent = c.hero?.primaryButton || 'Solicitar serviço';
    primaryBtn.setAttribute('data-tab-link', 'solicitar');
  }
  const secondaryBtn = document.getElementById('heroSecondaryBtn');
  if (secondaryBtn) {
    secondaryBtn.textContent = c.hero?.secondaryButton || 'Ver serviços';
    secondaryBtn.setAttribute('data-tab-link', 'servicos');
  }

  renderDynamicStats(c.hero?.stats);
  renderFeatures(c.features);

  // Services section
  setText('servicesTitle', c.servicesSection?.title);
  setText('servicesSubtitle', c.servicesSection?.subtitle);

  // Request section
  setText('requestTitle', c.requestSection?.title);
  setText('requestSubtitle', c.requestSection?.subtitle);
  const reqBtn = document.getElementById('requestSubmitBtn');
  if (reqBtn) reqBtn.textContent = c.requestSection?.button || 'Enviar solicitação';

  // Contact
  setText('contactTitle', c.contact?.title);
  setText('contactSubtitle', c.contact?.subtitle);
  setText('contactCtaTitle', c.contact?.ctaTitle || 'Pronto para começar?');
  setText('contactCtaText', c.contact?.ctaText || 'Faça sua solicitação em poucos minutos e receba um retorno da nossa equipe.');
  const contactCtaBtn = document.getElementById('contactCtaBtn');
  if (contactCtaBtn) contactCtaBtn.textContent = c.contact?.ctaButton || 'Solicitar serviço';
  renderContactChannels(c.contact);
  renderSocialLinks(c.socialLinks);

  // Visibility toggles (simple interactive control from admin)
  const vis = c.visibility || {};
  const toggleDisplay = (id, visible) => {
    const el = document.getElementById(id);
    if (el) el.style.display = (visible === false) ? 'none' : '';
  };
  toggleDisplay('heroCard', vis.heroCard);
  toggleDisplay('heroStats', vis.stats);
  toggleDisplay('featuresGrid', vis.features);
  toggleDisplay('contactCtaCard', vis.contactCta);
  toggleDisplay('contactSocialLinks', vis.social);
  toggleDisplay('footerSocialLinks', vis.social);
  toggleDisplay('footerLinks', vis.footerLinks);

  // Footer
  setText('footerCopyright', c.footer?.copyright);
  setText('footerNote', c.footer?.note);
  renderFooterLinks(c.footer?.links);

  // Custom tabs
  renderCustomTabs(c.customTabs || []);

  // Marketplace (vitrine + carrinho + avaliações)
  renderMarketplace();
  renderCart();
}

function applyCardStyle(style) {
  const card = document.getElementById('heroCard');
  if (!card || !style || typeof style !== 'object') return;
  const map = {
    '--card-bg-start': style.backgroundStart,
    '--card-bg-end': style.backgroundEnd,
    '--card-border-color': style.borderColor,
    '--status-bg': style.statusBackground,
    '--status-color': style.statusColor,
    '--status-border-color': style.statusBorderColor,
    '--status-dot-color': style.statusDotColor,
    '--card-title-color': style.titleColor,
    '--card-text-color': style.textColor,
    '--check-color': style.checkColor,
    '--check-bg': style.checkBackground,
    '--card-check-text-color': style.checkTextColor,
    '--card-footer-color': style.footerColor,
    '--avatar-border-color': style.avatarBorderColor
  };
  Object.entries(map).forEach(([key, value]) => {
    if (value) card.style.setProperty(key, String(value));
    else card.style.removeProperty(key);
  });
}

function renderHeroStatusIcon(src) {
  const dot = document.getElementById('heroCardStatusDot');
  const iconWrap = document.getElementById('heroCardStatusIcon');
  const url = String(src || '').trim();
  if (!dot || !iconWrap) return;
  if (url) {
    iconWrap.innerHTML = `<img src="${escapeHtml(url)}" alt="">`;
    iconWrap.hidden = false;
    dot.style.display = 'none';
  } else {
    iconWrap.innerHTML = '';
    iconWrap.hidden = true;
    dot.style.display = '';
  }
}

function renderHeroChecklist(items) {
  const wrap = document.getElementById('heroCheckList');
  if (!wrap) return;
  const list = Array.isArray(items) ? items : [];
  wrap.innerHTML = list.map(item => {
    const image = String(item.iconImage || '').trim();
    const icon = image
      ? `<img class="check-icon-img" src="${escapeHtml(image)}" alt="">`
      : `<span class="check-icon">${escapeHtml(item.icon || '✓')}</span>`;
    return `<li>${icon}<span>${escapeHtml(item.text || '')}</span></li>`;
  }).join('');
}

function renderHeroAvatars(items) {
  const wrap = document.getElementById('heroAvatars');
  if (!wrap) return;
  const list = Array.isArray(items) ? items : [];
  wrap.innerHTML = list.map(item => {
    const image = String(item.image || '').trim();
    if (image) return `<span class="avatar avatar-img"><img src="${escapeHtml(image)}" alt=""></span>`;
    const color = String(item.color || '').trim();
    const initial = escapeHtml(String(item.initial || '').trim().charAt(0).toUpperCase());
    return `<span class="avatar"${color ? ` style="background:${escapeHtml(color)}"` : ''}>${initial}</span>`;
  }).join('');
}

function renderDynamicStats(stats) {
  const wrap = document.getElementById('heroStats');
  if (!wrap) return;
  const list = Array.isArray(stats) ? stats : [];
  if (!list.length) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = list.map(s => `
    <div class="stat">
      <span class="stat-number">${escapeHtml(s.number || '')}</span>
      <span class="stat-label">${escapeHtml(s.label || '')}</span>
    </div>
  `).join('');
}

function renderFeatures(features) {
  const grid = document.getElementById('featuresGrid');
  if (!grid) return;
  const list = Array.isArray(features)
    ? features
    : [
        { icon: '⚡', title: 'Agilidade', description: 'Resposta rápida e processos simples para você não perder tempo.' },
        { icon: '🛡️', title: 'Confiança', description: 'Transparência em cada etapa, do orçamento à entrega final.' },
        { icon: '🎯', title: 'Personalizado', description: 'Soluções pensadas para a sua necessidade real.' },
        { icon: '💬', title: 'Suporte', description: 'Acompanhamento próximo para tirar dúvidas quando você precisar.' }
      ];
  if (!list.length) { grid.innerHTML = ''; return; }
  grid.innerHTML = list.map(f => `
    <article class="feature-card">
      <div class="feature-icon">${escapeHtml(f.icon || '✦')}</div>
      <h3>${escapeHtml(f.title || '')}</h3>
      <p>${escapeHtml(f.description || '')}</p>
    </article>
  `).join('');
}

function renderContactChannels(contact) {
  const wrap = document.getElementById('contactCards');
  if (!wrap) return;
  let list = Array.isArray(contact?.channels) ? contact.channels : [];
  if (!list.length) {
    // Compatibilidade com o formato antigo
    list = [
      { icon: '📱', label: 'WhatsApp / Telefone', value: contact?.whatsapp || '-' },
      { icon: '✉️', label: 'E-mail', value: contact?.email || '-' },
      { icon: '🕒', label: 'Horário', value: contact?.hours || '-' }
    ].filter(x => x.value !== '-');
  }
  if (!list.length) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = list.map(ch => {
    const value = String(ch.value || '');
    let href = '';
    if (/^https?:\/\//i.test(value)) href = value;
    else if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(value)) href = 'mailto:' + value;
    else if (/^\+?[\d\s()\-]{8,}$/.test(value)) href = 'tel:' + value.replace(/[^\d+]/g, '');
    const valueHtml = href
      ? `<a href="${escapeHtml(href)}" target="${href.startsWith('http') ? '_blank' : '_self'}" rel="noopener noreferrer">${escapeHtml(value)}</a>`
      : escapeHtml(value);
    return `
      <div class="contact-card">
        <div class="contact-card-icon">${escapeHtml(ch.icon || '✦')}</div>
        <div>
          <p class="contact-card-label">${escapeHtml(ch.label || '')}</p>
          <p class="contact-card-value">${valueHtml}</p>
        </div>
      </div>
    `;
  }).join('');
}

function renderFooterLinks(links) {
  const wrap = document.getElementById('footerLinks');
  if (!wrap) return;
  const list = Array.isArray(links) ? links : [];
  wrap.innerHTML = list.map(l => `<a href="${escapeHtml(l.url || '#')}">${escapeHtml(l.label || '')}</a>`).join('');
}

function socialHref(url, network = '', label = '') {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
  if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(value)) return 'mailto:' + value;

  const net = String(network || label || '').toLowerCase();
  const digits = value.replace(/[^\d]/g, '');
  if (/^\+?[\d\s()\-]{8,}$/.test(value)) {
    if (net.includes('whats')) return 'https://wa.me/' + digits.replace(/^\+/, '');
    return 'tel:' + value.replace(/[^\d+]/g, '');
  }

  const handle = value.replace(/^@/, '');
  if (net.includes('instagram')) return 'https://instagram.com/' + encodeURIComponent(handle);
  if (net.includes('tiktok')) return 'https://tiktok.com/@' + encodeURIComponent(handle);
  if (net.includes('facebook')) return 'https://facebook.com/' + encodeURIComponent(handle);
  if (net.includes('youtube')) return 'https://youtube.com/@' + encodeURIComponent(handle);
  if (net.includes('email') || net.includes('e-mail')) return 'mailto:' + value;
  return 'https://' + value.replace(/^\/+/, '');
}

function renderSocialLinks(links) {
  const list = Array.isArray(links) ? links : [];
  const items = list.map(s => {
    const label = String(s.label || s.network || 'Rede social').trim();
    const href = socialHref(s.url, s.network, label);
    return { label, icon: String(s.icon || '✦').trim() || '✦', href };
  }).filter(s => !!s.href);

  ['contactSocialLinks', 'footerSocialLinks'].forEach(id => {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    if (!items.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = items.map(s => {
      const label = escapeHtml(s.label);
      const icon = escapeHtml(s.icon);
      const href = escapeHtml(s.href);
      return `<a class="social-btn" href="${href}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label}">
        <span class="social-icon">${icon}</span><span class="social-label">${label}</span>
      </a>`;
    }).join('');
  });

  document.querySelectorAll('.social-btn').forEach(btn => {
    if (btn.dataset.socialBound) return;
    btn.dataset.socialBound = '1';
    btn.addEventListener('click', (e) => {
      const href = btn.getAttribute('href') || '';
      if (!href || href === '#') { e.preventDefault(); return; }
      if (href.startsWith('mailto:') || href.startsWith('tel:')) return;
      e.preventDefault();
      const opened = window.open(href, '_blank', 'noopener,noreferrer');
      if (!opened) window.location.href = href;
    });
  });
}

function normalizeTabBlocks(tab) {
  if (Array.isArray(tab?.blocks) && tab.blocks.length) return tab.blocks;
  const text = String(tab?.content || '').trim();
  return text ? [{ type: 'text', value: text }] : [];
}

function renderTabBlocksHtml(tab) {
  const blocks = normalizeTabBlocks(tab);
  if (!blocks.length) return '<p class="content-empty">Nenhum conteúdo adicionado ainda.</p>';
  return blocks.map(block => {
    const type = block?.type || 'text';
    if (type === 'heading') {
      return `<h3 class="content-heading">${escapeHtml(block.value || '')}</h3>`;
    }
    if (type === 'text') {
      const text = escapeHtml(block.value || '').replace(/\n/g, '<br>');
      return text ? `<div class="content-text">${text}</div>` : '';
    }
    if (type === 'image') {
      const url = escapeHtml(block.url || '');
      if (!url) return '';
      const caption = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '';
      return `<figure class="content-media"><img src="${url}" alt="${escapeHtml(block.caption || 'Imagem')}" loading="lazy">${caption}</figure>`;
    }
    if (type === 'gallery') {
      const urls = Array.isArray(block.urls) ? block.urls : String(block.urls || '').split('\n').map(s => s.trim()).filter(Boolean);
      if (!urls.length) return '';
      return `<div class="content-gallery">${urls.map(u => `<figure class="content-media"><img src="${escapeHtml(u)}" alt="Imagem" loading="lazy"></figure>`).join('')}</div>`;
    }
    if (type === 'products') {
      if (_cachedContent && _cachedContent.visibility && _cachedContent.visibility.products === false) return '';
      const manualItems = (block && block.name) ? [block] : (Array.isArray(block.items) ? block.items : []);
      const catalog = (_cachedContent && Array.isArray(_cachedContent.products)) ? _cachedContent.products : [];
      const items = manualItems.length ? manualItems : catalog;
      const title = block && block.title ? `<h3 class="content-heading">${escapeHtml(block.title)}</h3>` : '';
      if (!items.length) return `${title}<p class="content-empty">Nenhum produto cadastrado ainda. Adicione produtos no painel admin (seção Produtos).</p>`;
      const mode = (block && block.mode) === 'cart' ? 'cart' : 'order';
      const btnLabel = escapeHtml((block && block.buttonLabel) || (mode === 'cart' ? 'Adicionar ao carrinho' : 'Pedir este produto'));
      return `${title}<div class="content-products">${items.map(p => {
        const name = escapeHtml(p.name || 'Produto');
        const price = escapeHtml(p.price || '');
        const desc = p.description ? `<p class="content-product-desc">${escapeHtml(p.description)}</p>` : '';
        const icon = escapeHtml(p.icon || '📦');
        const img = (p.image || '').trim();
        const media = img
          ? `<img src="${escapeHtml(img)}" alt="${name}" class="content-product-img" loading="lazy">`
          : `<div class="content-product-icon" aria-hidden="true">${icon}</div>`;
        const pid = escapeHtml(String(p.id || ''));
        const action = mode === 'cart'
          ? `<button type="button" class="btn btn-primary btn-sm product-cart-btn" data-product-id="${pid}" data-product-name="${name}">${btnLabel}</button>`
          : `<button type="button" class="btn btn-primary btn-sm product-order-btn" data-product-name="${name}" data-product-id="${pid}">${btnLabel}</button>`;
        return `<div class="content-product">${media}<div class="content-product-body"><h3>${name}</h3>${price ? `<p class="content-product-price">${price}</p>` : ''}${desc}${action}</div></div>`;
      }).join('')}</div>`;
    }
    if (type === 'reviews') {
      const items = Array.isArray(block.items) ? block.items : ((_cachedContent && Array.isArray(_cachedContent.reviews)) ? _cachedContent.reviews : []);
      const title = block && block.title ? `<h3 class="content-heading">${escapeHtml(block.title)}</h3>` : '';
      if (!items.length) return `${title}<p class="content-empty">Nenhuma avaliação adicionada ainda.</p>`;
      return `${title}<div class="content-reviews">${items.map(r => {
        const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));
        return `<div class="content-review"><span class="content-review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span><strong>${escapeHtml(r.userName || r.name || 'Cliente')}</strong><p>${escapeHtml(r.text || r.comment || '')}</p></div>`;
      }).join('')}</div>`;
    }
    if (type === 'video') {
      // YouTube embed (watch, embed, youtu.be, shorts, live)
      const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      if (yt) {
        return `<div class="content-video"><iframe src="https://www.youtube.com/embed/${escapeHtml(yt[1])}?rel=0" title="Vídeo" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`;
      }
      const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      if (vimeo) {
        return `<div class="content-video"><iframe src="https://player.vimeo.com/video/${escapeHtml(vimeo[1])}" title="Vídeo" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
      }
      const safeUrl = escapeHtml(url);
      return `<div class="content-video"><video controls playsinline preload="metadata" src="${safeUrl}"></video></div>`;
    }
    if (type === 'button') {
      const label = escapeHtml(block.label || 'Clique aqui');
      const url = escapeHtml(block.url || '#');
      return `<div class="content-action"><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a></div>`;
    }
    return '';
  }).join('');
}

function renderCustomTabs(customTabs) {
  if (!navTabs) return;

  // Remove previously generated custom tab buttons
  navTabs.querySelectorAll('[data-custom-tab="true"]').forEach(el => el.remove());

  // Remove previously generated panels
  document.getElementById('customTabPanels').innerHTML = '';

  const tabs = Array.isArray(customTabs) ? customTabs : [];
  tabs.forEach(tab => {
    if (!tab || !tab.id || !tab.label) return;
    const btn = document.createElement('button');
    btn.className = 'nav-tab';
    btn.dataset.tab = tab.id;
    btn.dataset.customTab = 'true';
    btn.textContent = tab.label;
    navTabs.appendChild(btn);

    const panel = document.createElement('section');
    panel.className = 'tab-panel';
    panel.id = `tab-${tab.id}`;
    const bg = (tab.backgroundImage || '').trim();
    if (bg) {
      panel.style.backgroundImage = `linear-gradient(rgba(11,18,32,0.55), rgba(11,18,32,0.72)), url('${bg.replace(/'/g, "\\'")}')`;
      panel.style.backgroundSize = 'cover';
      panel.style.backgroundPosition = 'center';
      panel.style.backgroundRepeat = 'no-repeat';
    }
    panel.innerHTML = `
      <section class="section custom-tab-content">
        <div class="container">
          <div class="section-head">
            <p class="eyebrow">Conteúdo</p>
            <h2 class="section-title">${escapeHtml(tab.label)}</h2>
          </div>
          <div class="content-card">
            <div class="content-body">${renderTabBlocksHtml(tab)}</div>
          </div>
        </div>
      </section>
    `;
    document.getElementById('customTabPanels').appendChild(panel);
  });

  // Rebind tab clicks
  bindTabClicks();
}

// ========== Tabs ==========
function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `tab-${tabId}`);
  });
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  closeMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindTabClicks() {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-tab-link]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(el.dataset.tabLink);
    });
  });
}

function closeMenu() {
  if (!mainNav || !menuToggle) return;
  mainNav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}

if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
}

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;
    const target = document.querySelector(targetId);
    if (target) {
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  });
});

// ========== Services ==========
async function renderServices() {
  const services = _cachedServices && _cachedServices.length ? _cachedServices : await loadServices();
  _cachedServices = services;
  if (!servicesGrid) return;

  if (!services.length) {
    servicesGrid.innerHTML = `
      <div class="content-card" style="grid-column:1/-1;">
        <p style="color:var(--text-muted)">Nenhum serviço cadastrado ainda.</p>
      </div>`;
    return;
  }

  servicesGrid.innerHTML = services.map(s => `
    <article class="service-card" data-service="${escapeHtml(s.name)}">
      <div class="service-icon">${escapeHtml(s.icon || '✦')}</div>
      <h3>${escapeHtml(s.name || 'Serviço')}</h3>
      <p>${escapeHtml(s.description || '')}</p>
      <div class="service-meta">
        <span class="service-price">${escapeHtml(s.price || 'Sob orçamento')}</span>
        ${s.tag ? `<span class="service-tag">${escapeHtml(s.tag)}</span>` : ''}
      </div>
      <button class="btn btn-outline btn-full" data-request-service="${escapeHtml(s.name)}">Solicitar</button>
    </article>
  `).join('');

  servicesGrid.querySelectorAll('[data-request-service]').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.requestService;
      const select = document.getElementById('req_service');
      if (select) {
        const match = Array.from(select.options).find(o => o.value === name || o.textContent === name);
        if (match) select.value = match.value;
      }
      switchTab('solicitar');
    });
  });
}

let _cachedServices = [];
let _cachedContent = null;

function currentRequestFields() {
  const c = _cachedContent || getContent();
  const list = Array.isArray(c.requestFields) ? c.requestFields : [];
  return list.filter(f => f.enabled !== false && f.key);
}

function renderRequestFields() {
  if (!requestFieldsWrap) return;
  const fields = currentRequestFields();
  const services = _cachedServices || [];

  if (!fields.length) {
    requestFieldsWrap.innerHTML = '<p class="form-note">Nenhum campo configurado. Adicione campos no painel administrativo.</p>';
    return;
  }

  requestFieldsWrap.innerHTML = fields.map(f => {
    const id = 'req_' + f.key;
    const label = escapeHtml(f.label || f.key) + (f.required ? ' *' : '');
    const required = f.required ? 'required' : '';
    let control;
    if (f.type === 'service') {
      control = `
        <select id="${id}" data-field-key="${escapeHtml(f.key)}" ${required}>
          <option value="">Selecione um serviço</option>
          ${services.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('')}
        </select>`;
    } else if (f.type === 'textarea') {
      control = `<textarea id="${id}" data-field-key="${escapeHtml(f.key)}" rows="5" placeholder="${escapeHtml(f.placeholder || '')}" ${required}></textarea>`;
    } else {
      const type = ['tel', 'email', 'number', 'date'].includes(f.type) ? f.type : 'text';
      control = `<input type="${type}" id="${id}" data-field-key="${escapeHtml(f.key)}" placeholder="${escapeHtml(f.placeholder || '')}" ${required}>`;
    }
    return `<label class="field"><span>${label}</span>${control}</label>`;
  }).join('');
}

async function fillServiceOptions() {
  _cachedServices = await loadServices();
  renderRequestFields();
}

// ========== Orders ==========
async function createOrder(data) {
  if (window.Store) {
    return await window.Store.createOrder(data);
  }
  const orders = loadOrders();
  const order = {
    id: 'PED-' + new Date().getFullYear() + '-' + String(orders.length + 1).padStart(4, '0'),
    ...data,
    status: 'pendente',
    createdAt: new Date().toISOString()
  };
  orders.unshift(order);
  saveOrders(orders);
  return order;
}

function showRequestFeedback(msg, type = '') {
  if (requestFeedback) {
    requestFeedback.textContent = msg;
    requestFeedback.className = `form-feedback ${type}`;
  }
  // Visible toast for cases where the request form is not on screen (e.g. store tab)
  const requestTabActive = !!document.getElementById('tab-solicitar')?.classList.contains('active');
  if (!requestTabActive || !requestFeedback) {
    let toast = document.getElementById('siteToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'siteToast';
      toast.className = 'site-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = `site-toast show ${type || ''}`.trim();
    clearTimeout(showRequestFeedback._t);
    showRequestFeedback._t = setTimeout(() => { toast.classList.remove('show'); }, 3200);
  }
}

if (requestForm) {
  requestForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fields = currentRequestFields();
    const data = {};
    const missing = [];

    if (!fields.length) {
      showRequestFeedback('Nenhum campo de solicitação está disponível no momento.', 'error');
      return;
    }

    fields.forEach(f => {
      const el = requestFieldsWrap.querySelector(`[data-field-key="${CSS.escape(f.key)}"]`);
      const value = el ? String(el.value || '').trim() : '';
      data[f.key] = value;
      if (f.required && !value) missing.push(f.label || f.key);
    });

    if (missing.length) {
      showRequestFeedback('Preencha os campos obrigatórios: ' + missing.join(', ') + '.', 'error');
      return;
    }

    try {
      const order = await createOrder(data);
      requestForm.reset();
      showRequestFeedback(`Solicitação ${order.id} enviada! Entraremos em contato em breve.`, 'success');
    } catch (err) {
      console.error(err);
      showRequestFeedback('Não foi possível enviar a solicitação. Tente novamente.', 'error');
    }
  });
}

// ========== Intro video ==========
const INTRO_VIDEO_DESKTOP_KEY = 'introVideoDesktopBlob';
const INTRO_VIDEO_MOBILE_KEY = 'introVideoMobileBlob';
const IDB_NAME = 'site_demo_admin_db';
const IDB_STORE = 'assets';
const DEFAULT_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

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
    if (window.Store) {
      const remote = await window.Store.getSettings();
      if (remote) return normalizeSettings(remote);
    }
  } catch (e) { /* fallback */ }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch (e) {
    return normalizeSettings(null);
  }
}

function openIntroDb() {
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

async function idbGet(key) {
  try {
    const db = await openIntroDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => { const val = req.result; db.close(); resolve(val); };
      req.onerror = () => { const err = req.error; db.close(); reject(err); };
    });
  } catch (e) { return null; }
}

function isMobileDevice() {
  return window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches;
}

(async function initIntro() {
  const overlay = document.getElementById('introOverlay');
  if (!overlay) return;
  const settings = await loadSettings();

  if (!settings.introEnabled) {
    overlay.remove();
    document.body.classList.remove('intro-active');
    return;
  }

  document.body.classList.add('intro-active');
  const video = document.getElementById('introVideo');
  const source = document.getElementById('introVideoSource');
  const fill = document.getElementById('introLoadingFill');
  const skipBtn = document.getElementById('introSkip');

  let finished = false;
  let fallbackTimer = null;
  let objectUrl = null;

  function setProgress(pct) {
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function finishIntro() {
    if (finished) return;
    finished = true;
    setProgress(100);
    clearTimeout(fallbackTimer);
    setTimeout(() => {
      overlay.classList.add('hidden');
      document.body.classList.remove('intro-active');
      setTimeout(() => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        overlay.remove();
      }, 700);
    }, 350);
  }

  function fakeProgressAndFinish() {
    let p = 0;
    const step = () => {
      if (finished) return;
      p += 8;
      setProgress(p);
      if (p >= 100) finishIntro();
      else setTimeout(step, 120);
    };
    step();
  }

  async function resolveSourceForConfig(config, kind) {
    if (!config) return null;
    if (config.source === 'upload') {
      const key = kind === 'mobile' ? INTRO_VIDEO_MOBILE_KEY : INTRO_VIDEO_DESKTOP_KEY;
      let blob = await idbGet(key);
      if (!blob && kind === 'desktop') blob = await idbGet('introVideoBlob');
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        return objectUrl;
      }
      if (config.url?.trim()) return config.url.trim();
      return null;
    }
    if (config.url?.trim()) return config.url.trim();
    return null;
  }

  async function resolveVideoSrc() {
    if (isMobileDevice()) {
      const mobileSrc = await resolveSourceForConfig(settings.mobile, 'mobile');
      if (mobileSrc) return mobileSrc;
    }
    const desktopSrc = await resolveSourceForConfig(settings.desktop, 'desktop');
    if (desktopSrc) return desktopSrc;
    return DEFAULT_VIDEO;
  }

  function bindVideoEvents() {
    if (!video) { fakeProgressAndFinish(); return; }
    video.addEventListener('timeupdate', () => {
      if (video.duration && isFinite(video.duration)) setProgress((video.currentTime / video.duration) * 100);
    });
    video.addEventListener('ended', finishIntro);
    video.addEventListener('error', fakeProgressAndFinish);
    const promise = video.play();
    if (promise?.catch) promise.catch(fakeProgressAndFinish);
  }

  async function start() {
    try {
      const src = await resolveVideoSrc();
      if (video && src && source) {
        source.src = src;
        source.removeAttribute('type');
        try { video.load(); } catch (e) { /* ignore */ }
      }
      bindVideoEvents();
      await applyContent();
    } catch (e) {
      console.error('Erro na intro:', e);
      fakeProgressAndFinish();
    }
  }

  fallbackTimer = setTimeout(finishIntro, 12000);
  if (skipBtn) skipBtn.addEventListener('click', finishIntro);

  document.addEventListener('keydown', function onKey(e) {
    if (finished) { document.removeEventListener('keydown', onKey); return; }
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finishIntro();
  });

  start();
})();

// ========== Carrinho ==========
const CART_KEY_LOCAL = 'site_demo_cart_v1';

async function readCart() {
  if (window.Store && window.Store.isReady()) {
    try { return await window.Store.getCart(); } catch (e) { console.error(e); }
  }
  const data = loadJSON(CART_KEY_LOCAL, []);
  return Array.isArray(data) ? data : [];
}
function cartProducts() {
  return (_cachedContent && Array.isArray(_cachedContent.products)) ? _cachedContent.products : [];
}
function priceToNumber(value) {
  const n = parseFloat(String(value ?? '').replace(/[^0-9,.-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
function marketCurrency() {
  return (_cachedContent?.marketplace?.currency || 'R$').trim() || 'R$';
}
function formatPrice(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const n = priceToNumber(raw);
  if (!n && !/^[\dR$]/.test(raw)) return raw;
  return `${marketCurrency()} ${n.toFixed(2)}`;
}

function renderMarketplace() {
  const panel = document.getElementById('tab-marketplace');
  if (!panel) return;
  const c = _cachedContent || {};
  const mp = c.marketplace || {};
  const navBtn = document.querySelector('.nav-tab[data-tab="marketplace"]');
  const enabled = mp.enabled !== false;
  panel.style.display = enabled ? '' : 'none';
  if (navBtn) navBtn.style.display = enabled ? '' : 'none';
  if (!enabled) return;

  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text || ''; };
  setText('marketplaceEyebrow', mp.title || 'Marketplace');
  setText('marketplaceTitle', mp.title || 'Marketplace');
  setText('marketplaceSubtitle', mp.subtitle);
  setText('marketplaceDescription', mp.description);

  const banner = document.getElementById('marketplaceBanner');
  if (banner) {
    const bg = (mp.bannerImage || '').trim();
    if (bg) {
      banner.style.backgroundImage = `linear-gradient(rgba(11,18,32,0.35), rgba(11,18,32,0.6)), url('${bg.replace(/'/g, "\\'")}')`;
      banner.hidden = false;
    } else {
      banner.style.backgroundImage = '';
      banner.hidden = true;
    }
  }

  const catSel = document.getElementById('marketCategory');
  if (catSel) {
    const cats = Array.isArray(mp.categories) && mp.categories.length ? mp.categories : ['Todos'];
    const current = catSel.value;
    catSel.innerHTML = '<option value="">Todas as categorias</option>' + cats
      .filter(cat => String(cat).trim() && String(cat).trim().toLowerCase() !== 'todos')
      .map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
    if ([...catSel.options].some(o => o.value === current)) catSel.value = current;
  }

  const products = cartProducts().filter(p => p.active !== false);
  const term = (document.getElementById('marketSearch')?.value || '').trim().toLowerCase();
  const category = document.getElementById('marketCategory')?.value || '';
  const visible = products.filter(p => {
    const matchTerm = !term || String(p.name || '').toLowerCase().includes(term) || String(p.description || '').toLowerCase().includes(term);
    const matchCat = !category || String(p.category || 'Serviços') === category;
    return matchTerm && matchCat;
  });

  const wrap = document.getElementById('marketProducts');
  const empty = document.getElementById('marketEmpty');
  if (wrap) {
    wrap.innerHTML = visible.map(p => {
      const name = escapeHtml(p.name || 'Produto');
      const img = (p.image || '').trim();
      const media = img
        ? `<img src="${escapeHtml(img)}" alt="${name}" class="content-product-img" loading="lazy">`
        : `<div class="content-product-icon" aria-hidden="true">${escapeHtml(p.icon || '📦')}</div>`;
      const desc = p.description ? `<p class="content-product-desc">${escapeHtml(p.description)}</p>` : '';
      const price = formatPrice(p.price);
      const stock = String(p.stock ?? '').trim();
      const stockTag = stock ? `<span class="market-stock">${escapeHtml(stock)}</span>` : '';
      const pid = escapeHtml(String(p.id || ''));
      return `<div class="content-product">${media}<div class="content-product-body">
        ${stockTag}<h3>${name}</h3>${price ? `<p class="content-product-price">${escapeHtml(price)}</p>` : ''}${desc}
        <div class="market-product-actions">
          <button type="button" class="btn btn-primary btn-sm product-cart-btn" data-product-id="${pid}" data-product-name="${name}">Adicionar ao carrinho</button>
          <button type="button" class="btn btn-ghost btn-sm product-order-btn" data-product-name="${name}" data-product-id="${pid}">Pedir</button>
        </div>
      </div></div>`;
    }).join('');
  }
  if (empty) empty.style.display = visible.length ? 'none' : 'block';

  const reviews = Array.isArray(c.reviews) ? c.reviews : [];
  const reviewsWrap = document.getElementById('marketReviews');
  const reviewsEmpty = document.getElementById('marketReviewsEmpty');
  if (reviewsWrap) {
    reviewsWrap.innerHTML = reviews.map(r => {
      const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));
      return `<div class="content-review"><span class="content-review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span><strong>${escapeHtml(r.userName || r.name || 'Cliente')}</strong><p>${escapeHtml(r.text || r.comment || '')}</p></div>`;
    }).join('');
  }
  if (reviewsEmpty) reviewsEmpty.style.display = reviews.length ? 'none' : 'block';
}

async function renderCart() {
  const cart = await readCart();
  const cartEmpty = document.getElementById('cartEmpty');
  const cartItems = document.getElementById('cartItems');
  const cartFooter = document.getElementById('cartFooter');
  const cartTotal = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('cartCheckout');

  if (!cart || !cart.length) {
    if (cartEmpty) cartEmpty.style.display = 'block';
    if (cartItems) cartItems.style.display = 'none';
    if (cartFooter) cartFooter.style.display = 'none';
    return;
  }
  if (cartEmpty) cartEmpty.style.display = 'none';
  if (cartItems) cartItems.style.display = 'grid';
  if (cartFooter) cartFooter.style.display = 'flex';

  const products = cartProducts();
  let total = 0;
  cartItems.innerHTML = cart.map(item => {
    const product = products.find(p => String(p.id) === String(item.productId));
    const priceNum = priceToNumber(product ? product.price : 0) * (item.quantity || 1);
    total += priceNum;
    return `<div class="cart-item"><span class="cart-item-name">${escapeHtml(product ? product.name : 'Produto')}</span> <span class="cart-item-qty">Qtd: ${item.quantity}</span> <span class="cart-item-price">${marketCurrency()} ${priceNum.toFixed(2)}</span> <button type="button" class="btn btn-ghost btn-sm cart-remove" data-product-id="${escapeHtml(String(item.productId || ''))}">Remover</button></div>`;
  }).join('');

  if (cartTotal) cartTotal.textContent = `${marketCurrency()} ${total.toFixed(2)}`;
  if (checkoutBtn) checkoutBtn.onclick = checkoutCart;
}

async function checkoutCart() {
  const cart = await readCart();
  if (!cart.length) { showRequestFeedback('Carrinho vazio.', 'error'); return; }
  const products = cartProducts();
  const items = cart.map(item => {
    const product = products.find(p => String(p.id) === String(item.productId));
    const quantity = Math.max(1, Number(item.quantity) || 1);
    return {
      productId: item.productId,
      name: product ? (product.name || 'Produto') : 'Produto',
      price: product ? (product.price || '') : '',
      priceTotal: priceToNumber(product ? product.price : 0) * quantity,
      quantity
    };
  });
  const total = items.reduce((sum, it) => sum + it.priceTotal, 0);
  if (!window.confirm('Confirmar pedido?')) return;
  if (window.Store && window.Store.isReady()) {
    await window.Store.createOrder({ items, total, origin: 'carrinho' });
    await window.Store.clearCart();
  } else {
    saveJSON(ORDERS_KEY, [...loadJSON(ORDERS_KEY, []), { id: uid(), items, total, origin: 'carrinho', status: 'pendente', createdAt: new Date().toISOString() }]);
    saveJSON(CART_KEY_LOCAL, []);
  }
  await renderCart();
  showRequestFeedback('Pedido registrado. Obrigado!', 'success');
}

function prefillProductOrder(productName) {
  if (!productName) return;
  switchTab('solicitar');
  renderRequestFields();

  const fields = Array.from(document.querySelectorAll('#requestForm [data-field-key]'));
  // Prefer a service/product select or field
  let target = fields.find(el => {
    const key = (el.dataset.fieldKey || '').toLowerCase();
    return key.includes('service') || key.includes('servico') || key.includes('produto') || key.includes('product');
  });

  // Fallback: first select
  if (!target) target = fields.find(el => el.tagName === 'SELECT');

  if (target && target.tagName === 'SELECT') {
    let opt = Array.from(target.options).find(o => o.value === productName);
    if (!opt) {
      opt = document.createElement('option');
      opt.value = productName;
      opt.textContent = productName;
      target.appendChild(opt);
    }
    target.value = productName;
    target.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (target) {
    target.value = productName;
    target.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    // Fallback: put in first textarea (details/message)
    const textarea = fields.find(el => el.tagName === 'TEXTAREA');
    if (textarea && !textarea.value.trim()) {
      textarea.value = `Tenho interesse no produto: ${productName}`;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  const form = document.getElementById('requestForm');
  if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showRequestFeedback(`Produto selecionado: ${productName}. Complete os dados e envie o pedido.`, 'success');
}

async function addProductToCart(productId, productName) {
  if (!productId) {
    showRequestFeedback('Não foi possível adicionar este produto ao carrinho. Use o modo "Pedir".', 'error');
    return;
  }
  if (window.Store && window.Store.isReady()) {
    await window.Store.addToCart(productId, 1);
  } else {
    const cart = loadJSON(CART_KEY_LOCAL, []);
    const existing = cart.find(i => String(i.productId) === String(productId));
    if (existing) existing.quantity = (existing.quantity || 1) + 1;
    else cart.push({ productId, quantity: 1 });
    saveJSON(CART_KEY_LOCAL, cart);
  }
  await renderCart();
  showRequestFeedback(`${productName || 'Produto'} adicionado ao carrinho.`, 'success');
}

const marketSearchEl = document.getElementById('marketSearch');
if (marketSearchEl) marketSearchEl.addEventListener('input', () => renderMarketplace());
const marketCategoryEl = document.getElementById('marketCategory');
if (marketCategoryEl) marketCategoryEl.addEventListener('change', () => renderMarketplace());

document.addEventListener('click', async (e) => {
  const orderBtn = e.target.closest('.product-order-btn');
  if (orderBtn) {
    e.preventDefault();
    prefillProductOrder(orderBtn.getAttribute('data-product-name') || '');
    return;
  }
  const cartBtn = e.target.closest('.product-cart-btn');
  if (cartBtn) {
    e.preventDefault();
    await addProductToCart(cartBtn.getAttribute('data-product-id') || '', cartBtn.getAttribute('data-product-name') || '');
    return;
  }
  const removeBtn = e.target.closest('.cart-remove');
  if (removeBtn) {
    e.preventDefault();
    const id = removeBtn.getAttribute('data-product-id');
    if (window.Store && window.Store.isReady()) {
      await window.Store.removeFromCart(id);
    } else {
      const cart = loadJSON(CART_KEY_LOCAL, []).filter(i => String(i.productId) !== String(id));
      saveJSON(CART_KEY_LOCAL, cart);
    }
    await renderCart();
  }
});

(async function initSite() {
  try {
    _cachedServices = await loadServices();
    renderServices();
    bindTabClicks();
    // Re-render fields now that services are loaded
    renderRequestFields();

    const authed = await isAuthed();
    if (adminNavLink) adminNavLink.style.display = authed ? 'inline-flex' : 'none';
    if (authed) await initQuickEdit();

    await renderCart();

    // Deep-link initial tab via hash
    const hashTab = window.location.hash.replace('#', '');
    if (hashTab && document.getElementById(`tab-${hashTab}`)) switchTab(hashTab);
  } catch (e) {
    console.error('Erro ao inicializar site:', e);
  }
})();

// ========== Quick edit (admin only) ==========
async function saveContent(c) {
  if (window.Store && window.Store.isReady()) {
    await window.Store.saveContent(c);
    return;
  }
  if (typeof window.saveSiteContent === 'function') window.saveSiteContent(c);
  else localStorage.setItem('site_demo_content_v1', JSON.stringify(c));
}

function parseSocialLines(text) {
  return String(text || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [label, url, icon] = line.split('|').map(s => (s || '').trim());
      return {
        id: 'social_quick_' + i,
        network: (label || 'custom').toLowerCase().replace(/\s+/g, ''),
        label: label || 'Rede social',
        url: url || '',
        icon: icon || '✦'
      };
    });
}

function socialLines(c) {
  const list = Array.isArray(c?.socialLinks) ? c.socialLinks : [];
  return list.map(s => [s.label || '', s.url || '', s.icon || ''].join(' | ')).join('\n');
}

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
function setColorValue(el, v, fallback) {
  if (!el) return;
  el.value = HEX_COLOR_RE.test(String(v || '')) ? v : (fallback || '#000000');
}
function getColorValue(el, fallback) {
  return el && HEX_COLOR_RE.test(el.value) ? el.value : (fallback || '');
}

function heroItemLines(items) {
  const list = Array.isArray(items) ? items : [];
  return list.map(item => [item.text || '', item.iconImage || item.icon || '✓'].join(' | ')).join('\n');
}

function parseHeroItems(text) {
  return String(text || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [body, rawIcon] = line.split('|').map(s => (s || '').trim());
      const icon = rawIcon || '✓';
      const isImage = /^(data:image\/|https?:\/\/|\/[\w.-]+\.(png|jpe?g|gif|webp|svg))/i.test(icon);
      return {
        id: 'hero_item_quick_' + i,
        text: body || 'Novo item',
        icon: isImage ? '✓' : icon,
        iconImage: isImage ? icon : ''
      };
    });
}

function heroAvatarLines(items) {
  const list = Array.isArray(items) ? items : [];
  return list.map(item => [item.initial || '', item.color || '', item.image || ''].join(' | ')).join('\n');
}

function parseHeroAvatars(text) {
  return String(text || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [initial, color, image] = line.split('|').map(s => (s || '').trim());
      return {
        id: 'hero_avatar_quick_' + i,
        initial: (initial || 'A').charAt(0).toUpperCase(),
        color: color || '#3b82f6',
        image
      };
    });
}

async function initQuickEdit() {
  const fab = document.getElementById('quickEditFab');
  const overlay = document.getElementById('quickEditOverlay');
  const form = document.getElementById('quickEditForm');
  const feedback = document.getElementById('quickEditFeedback');
  if (!fab || !overlay || !form) return;

  fab.hidden = false;

  const q = {
    brand: document.getElementById('qeBrand'),
    metaTitle: document.getElementById('qeMetaTitle'),
    accent: document.getElementById('qeAccent'),
    bg: document.getElementById('qeBg'),
    eyebrow: document.getElementById('qeEyebrow'),
    prefix: document.getElementById('qePrefix'),
    highlight: document.getElementById('qeHighlight'),
    subtitle: document.getElementById('qeSubtitle'),
    heroBg: document.getElementById('qeHeroBg'),
    heroBgFile: document.getElementById('qeHeroBgFile'),
    cardStatus: document.getElementById('qeCardStatus'),
    cardStatusIcon: document.getElementById('qeCardStatusIcon'),
    cardStatusIconFile: document.getElementById('qeCardStatusIconFile'),
    cardTitle: document.getElementById('qeCardTitle'),
    cardText: document.getElementById('qeCardText'),
    cardItems: document.getElementById('qeCardItems'),
    cardAvatars: document.getElementById('qeCardAvatars'),
    cardFooter: document.getElementById('qeCardFooter'),
    cardBgStart: document.getElementById('qeCardBgStart'),
    cardBgEnd: document.getElementById('qeCardBgEnd'),
    cardBorder: document.getElementById('qeCardBorder'),
    statusColor: document.getElementById('qeStatusColor'),
    statusBg: document.getElementById('qeStatusBg'),
    statusDot: document.getElementById('qeStatusDot'),
    cardTitleColor: document.getElementById('qeCardTitleColor'),
    cardTextColor: document.getElementById('qeCardTextColor'),
    social: document.getElementById('qeSocial'),
    visHeroCard: document.getElementById('qeVisHeroCard'),
    visStats: document.getElementById('qeVisStats'),
    visFeatures: document.getElementById('qeVisFeatures'),
    visSocial: document.getElementById('qeVisSocial')
  };

  const close = () => { overlay.hidden = true; };
  const open = () => {
    const c = _cachedContent || getContent();
    const set = (el, v) => { if (el) el.value = v ?? ''; };
    const check = (el, v) => { if (el) el.checked = v !== false; };
    set(q.brand, c.brand?.name);
    set(q.metaTitle, c.meta?.title);
    set(q.accent, c.theme?.accent);
    set(q.bg, c.theme?.background);
    set(q.eyebrow, c.hero?.eyebrow);
    set(q.prefix, c.hero?.titlePrefix);
    set(q.highlight, c.hero?.highlight);
    set(q.subtitle, c.hero?.subtitle);
    set(q.heroBg, c.hero?.backgroundImage);
    set(q.cardStatus, c.hero?.card?.status);
    set(q.cardStatusIcon, c.hero?.card?.statusIcon);
    set(q.cardTitle, c.hero?.card?.title);
    set(q.cardText, c.hero?.card?.text);
    set(q.cardItems, heroItemLines(c.hero?.cardChecklist));
    set(q.cardAvatars, heroAvatarLines(c.hero?.cardAvatars));
    set(q.cardFooter, c.hero?.card?.footer);
    const cs = c.hero?.card?.style || {};
    const defs = window.CARD_STYLE_DEFAULTS || {};
    setColorValue(q.cardBgStart, cs.backgroundStart, defs.backgroundStart);
    setColorValue(q.cardBgEnd, cs.backgroundEnd, defs.backgroundEnd);
    setColorValue(q.cardBorder, cs.borderColor, defs.borderColor);
    setColorValue(q.statusColor, cs.statusColor, defs.statusColor);
    setColorValue(q.statusBg, cs.statusBackground, defs.statusBackground);
    setColorValue(q.statusDot, cs.statusDotColor, defs.statusDotColor);
    setColorValue(q.cardTitleColor, cs.titleColor, defs.titleColor);
    setColorValue(q.cardTextColor, cs.textColor, defs.textColor);
    set(q.social, socialLines(c));
    check(q.visHeroCard, c.visibility?.heroCard);
    check(q.visStats, c.visibility?.stats);
    check(q.visFeatures, c.visibility?.features);
    check(q.visSocial, c.visibility?.social);
    feedback.textContent = '';
    feedback.className = 'form-feedback';
    overlay.hidden = false;
  };

  fab.addEventListener('click', open);
  document.getElementById('quickEditClose')?.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });

  q.heroBgFile?.addEventListener('change', () => {
    const file = q.heroBgFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      feedback.textContent = 'Escolha uma imagem válida.';
      feedback.className = 'form-feedback error';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { q.heroBg.value = String(reader.result || ''); };
    reader.readAsDataURL(file);
  });

  q.cardStatusIconFile?.addEventListener('change', () => {
    const file = q.cardStatusIconFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      feedback.textContent = 'Escolha uma imagem válida para o ícone do selo.';
      feedback.className = 'form-feedback error';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { q.cardStatusIcon.value = String(reader.result || ''); };
    reader.readAsDataURL(file);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.textContent = 'Salvando...';
    feedback.className = 'form-feedback';
    try {
      const c = JSON.parse(JSON.stringify(_cachedContent || getContent()));
      c.brand = c.brand || {};
      c.meta = c.meta || {};
      c.theme = c.theme || {};
      c.hero = c.hero || {};
      c.visibility = c.visibility || {};

      c.brand.name = q.brand.value.trim() || c.brand.name;
      c.meta.title = q.metaTitle.value.trim() || c.meta.title;
      c.theme.accent = q.accent.value.trim() || c.theme.accent;
      c.theme.background = q.bg.value.trim() || c.theme.background;
      c.hero.eyebrow = q.eyebrow.value.trim();
      c.hero.titlePrefix = q.prefix.value;
      c.hero.highlight = q.highlight.value.trim();
      c.hero.subtitle = q.subtitle.value.trim();
      c.hero.backgroundImage = q.heroBg.value.trim();
      c.hero.card = c.hero.card || {};
      c.hero.card.status = q.cardStatus.value.trim();
      c.hero.card.statusIcon = q.cardStatusIcon.value.trim();
      c.hero.card.title = q.cardTitle.value.trim();
      c.hero.card.text = q.cardText.value.trim();
      c.hero.cardChecklist = parseHeroItems(q.cardItems.value);
      c.hero.cardAvatars = parseHeroAvatars(q.cardAvatars.value);
      c.hero.card.footer = q.cardFooter.value.trim();
      c.hero.card.style = {
        ...c.hero.card.style,
        backgroundStart: getColorValue(q.cardBgStart),
        backgroundEnd: getColorValue(q.cardBgEnd),
        borderColor: getColorValue(q.cardBorder),
        statusColor: getColorValue(q.statusColor),
        statusBackground: getColorValue(q.statusBg),
        statusDotColor: getColorValue(q.statusDot),
        titleColor: getColorValue(q.cardTitleColor),
        textColor: getColorValue(q.cardTextColor)
      };
      const parsedSocial = parseSocialLines(q.social.value).filter(s => !!s.url);
      if (q.social.value.trim() && !parsedSocial.length) {
        throw new Error('Informe pelo menos uma rede com link, no formato: Nome | Link | Emoji');
      }
      c.socialLinks = parsedSocial;
      c.visibility.heroCard = !!q.visHeroCard.checked;
      c.visibility.stats = !!q.visStats.checked;
      c.visibility.features = !!q.visFeatures.checked;
      c.visibility.social = !!q.visSocial.checked;

      await saveContent(c);
      feedback.textContent = 'Salvo! Atualizando página...';
      feedback.className = 'form-feedback success';
      setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      console.error(err);
      feedback.textContent = 'Não foi possível salvar. Tente novamente.';
      feedback.className = 'form-feedback error';
    }
  });
}

// ========== Avaliações ==========
function renderReviews(reviews) {
  const wrapper = document.getElementById('reviewsList');
  const empty = document.getElementById('reviewsEmpty');
  if (!wrapper || !empty) return;
  if (!reviews || !reviews.length) {
    if (empty) empty.style.display = 'block';
    if (wrapper) wrapper.style.display = 'none';
    return;
  }
  if (empty) empty.style.display = 'none';
  if (wrapper) wrapper.style.display = 'block';
  wrapper.innerHTML = reviews.map(r => {
    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
    return `<div class="review-item"><span class="review-stars">${stars}</span><strong>${escapeHtml(r.userName || 'Cliente')}</p><p>${escapeHtml(r.text || '')}</p></div>`;
  }).join('');
}

// ========== Fim Avaliações ==========
