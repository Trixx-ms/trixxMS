// ========== Storage keys ==========
const SERVICES_KEY = 'site_demo_services_v1';
const ORDERS_KEY = 'site_demo_orders_v1';
function loadJSON(key, fallback) { try { const raw = localStorage.getItem(key); if (!raw) return fallback; return JSON.parse(raw); } catch (e) { return fallback; } }
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function uid() { return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function escapeHtml(str) { return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function setText(id, value) { const el = document.getElementById(id); if (!el) return; if (value === undefined || value === null || value === '') return; el.textContent = value; }


function defaultServices() {
  return [
    { id: 'alura', name: 'ALURA', category: 'Plataformas', price: 29.90, description: 'Acesso a cursos e trilhas de tecnologia para estudar no seu ritmo e desenvolver novas habilidades.', details: 'Plataforma de aprendizado com conteudos de programacao, dados, UX e mais.', rating: 4.8, reviewsCount: 124, reviews: [{name:'Mariana S.', text:'Conteudo excelente e muito organizado.'},{name:'Joao P.', text:'Ajudou bastante nos estudos de tecnologia.'}] },
    { id: 'speak', name: 'SPEAK', category: 'Plataformas', price: 24.90, description: 'Pratica de idiomas com atividades focadas em conversacao e compreensao do dia a dia.', details: 'Treino de ingles com atividades praticas, vocabulario e exercicios de escuta.', rating: 4.6, reviewsCount: 98, reviews: [{name:'Carla M.', text:'Muito bom para praticar ingles todo dia.'},{name:'Rafael L.', text:'Interface simples e atividades uteis.'}] },
    { id: 'leia-sp', name: 'LEIA SP', category: 'Plataformas', price: 19.90, description: 'Plataforma de leitura com acervo digital para incentivar o habito de ler e ampliar repertorio.', details: 'Acesso a livros e materiais de leitura para apoiar projetos escolares.', rating: 4.7, reviewsCount: 87, reviews: [{name:'Ana P.', text:'Tem bastante variedade de livros.'},{name:'Lucas R.', text:'Facil de usar e bem util para a escola.'}] },
    { id: 'matific', name: 'MATIFIC', category: 'Plataformas', price: 34.90, description: 'Atividades interativas de matematica para aprender de forma pratica, visual e divertida.', details: 'Jogos e desafios matematicos para fixar conceitos com pratica guiada.', rating: 4.9, reviewsCount: 143, reviews: [{name:'Beatriz C.', text:'Matematica ficou muito mais facil e divertida.'},{name:'Diego T.', text:'Otimo para treinar logica e exercicios.'}] },
    { id: 'tarefa-simples', name: 'Tarefa simples', category: 'Atividades', price: 9.90, description: 'Apoio para realizacao de uma tarefa objetiva, com orientacao clara e entrega rapida.', details: 'Ajuda pontual para concluir uma tarefa com orientacao clara.', rating: 4.5, reviewsCount: 56, reviews: [{name:'Fernanda A.', text:'Resolveu minha duvida rapidinho.'},{name:'Pedro H.', text:'Bom custo-beneficio.'}] },
    { id: 'orientacao-redacao', name: 'Orientação de redação', category: 'Redação', price: 14.90, description: 'Orientação para estruturar sua redação, organizar ideias e melhorar argumentos.', details: 'Planejamento da redação: tese, argumentos, estrutura e proposta de intervenção.', rating: 4.8, reviewsCount: 72, reviews: [{name:'Juliana F.', text:'Me ajudou a organizar as ideias.'},{name:'Bruno K.', text:'A orientação foi direta e muito útil.'}] },
    { id: 'correcao-feedback-redacao', name: 'Correção e feedback de redação', category: 'Redação', price: 19.90, description: 'Correção detalhada com comentários práticos para evoluir sua escrita na próxima versão.', details: 'Revisão completa com feedback por critério e sugestões objetivas de melhoria.', rating: 4.9, reviewsCount: 109, reviews: [{name:'Camila V.', text:'Feedback claro e me ajudou a melhorar muito.'},{name:'Igor N.', text:'Correção bem detalhada, valeu a pena.'}] }
  ];
  }
window.DEFAULT_SERVICES_FALLBACK = defaultServices();

async function loadServices() {
  let remote = null;
  if (window.Store) {
    try { const data = await window.Store.getServices(); if (Array.isArray(data)) remote = data; } catch (e) { console.warn('Store.getServices falhou, usando localStorage', e); }
  }
  const local = loadJSON(SERVICES_KEY, null);
  const isOldDefault = (arr) => Array.isArray(arr) && arr.length > 0 && arr.every(s => s && !s.category && typeof s.price === 'string')
    && arr.some(s => /Consultoria|Desenvolvimento|Manutencao/i.test(String(s.name||'')));

  if (Array.isArray(remote) && remote.length) return remote;
  if (Array.isArray(local) && local.length && !isOldDefault(local)) return local;
  if (Array.isArray(remote) && Array.isArray(local) && local.length && !isOldDefault(local)) return local;

  const seeded = (window.DEFAULT_SERVICES_FALLBACK || defaultServices());
  saveJSON(SERVICES_KEY, seeded);
  return seeded;
}

async function loadOrders() {
  let remote = null;
  if (window.Store && typeof window.Store.getOrders === "function" && (!window.Store.isReady || window.Store.isReady())) {
    try { const d = await window.Store.getOrders(); if (Array.isArray(d)) remote = d; } catch (e) { console.warn('Store.getOrders falhou, usando localStorage', e); }
  }
  if (Array.isArray(remote)) {
    saveJSON(ORDERS_KEY, remote);
    return remote;
  }
  const data = loadJSON(ORDERS_KEY, []);
  return Array.isArray(data) ? data : [];
}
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
  const logoSize = Number(c.brand?.logoSize || 0) || 0;
  const applyMark = (el, sizePx) => {
    if (!el) return;
    if (logoUrl) {
      const sizeStyle = sizePx ? ` style="width:${sizePx}px;height:${sizePx}px;"` : '';
      const imgStyle = sizePx ? ` style="width:100%;height:100%;object-fit:contain;"` : '';
      el.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img"${imgStyle}>`;
      el.classList.add('has-logo');
      if (sizePx) { el.style.width = sizePx + 'px'; el.style.height = sizePx + 'px'; }
      else { el.style.width = ''; el.style.height = ''; }
      // keep inner image styled
      const img = el.querySelector('img'); if (img && sizePx) { img.style.width='100%'; img.style.height='100%'; img.style.objectFit='contain'; }
    } else {
      el.textContent = mark;
      el.classList.remove('has-logo');
      el.style.width = ''; el.style.height = '';
    }
  };
  applyMark(document.getElementById('brandMark'), logoSize);
  applyMark(document.getElementById('footerBrandMark'), logoSize);
  const introMark = document.getElementById('introBrandInitial');
  if (introMark) {
    if (logoUrl) {
      introMark.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Logo" class="brand-logo-img"${logoSize ? ` style="width:100%;height:100%;object-fit:contain;"` : ''}>`;
      if (logoSize) { introMark.style.width = logoSize + 'px'; introMark.style.height = logoSize + 'px'; }
    } else {
      introMark.textContent = mark;
      introMark.style.width = ''; introMark.style.height = '';
    }
  }

  setText('heroEyebrow', c.hero?.eyebrow);
  const heroPrefix = String(c.hero?.titlePrefix ?? 'Serviços feitos para ');
  const heroHighlight = String(c.hero?.highlight ?? 'você');
  setText('heroTitlePrefix', (heroHighlight && heroPrefix && !/\s$/.test(heroPrefix)) ? (heroPrefix + ' ') : heroPrefix);
  setText('heroHighlight', heroHighlight);
  setText('heroSubtitle', c.hero?.subtitle);
  function activateTabSafe(tabId) {
    const nav = document.getElementById('navTabs');
    if (!nav) return false;
    const btn = Array.from(nav.querySelectorAll('.nav-tab[data-tab]')).find(b => b.getAttribute('data-tab') === tabId && b.style.display !== 'none' && !b.disabled);
    if (!btn) return false;
    btn.click();
    return true;
  }
  function navigateToSiteTarget(rawUrl) {
    const raw0 = String(rawUrl || '').trim() || '#contato';
    if (/^https?:\/\//i.test(raw0) || raw0.startsWith('mailto:') || raw0.startsWith('tel:')) {
      window.open(raw0, '_blank', 'noopener');
      return;
    }
    const raw = (raw0 === '#catalogo' || raw0 === 'catalogo') ? '#contato' : raw0;
    const hash = raw.startsWith('#') ? raw.slice(1) : raw;
    if (raw.startsWith('#') || (!raw.includes('/') && !raw.includes('.'))) {
      if (hash === 'inicio' || hash === 'contato' || hash === 'featuresSection') {
        activateTabSafe('inicio');
        setTimeout(() => {
          const el = document.getElementById(hash === 'inicio' ? 'inicio' : hash);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else if (hash === 'contato') window.location.hash = '#contato';
        }, 60);
        return;
      }
      if (hash === 'perfil' || hash === 'tab-perfil') { activateTabSafe('perfil'); return; }
      if (hash.startsWith('tab-')) {
        const tabId = hash.slice(4);
        if (activateTabSafe(tabId)) return;
      }
      if (activateTabSafe(hash)) return;
      const el = document.getElementById(hash);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      // fallback seguro
      activateTabSafe('inicio');
      setTimeout(() => { const contato = document.getElementById('contato'); if (contato) contato.scrollIntoView({behavior:'smooth', block:'start'}); }, 60);
      return;
    }
    window.location.href = raw;
  }  function runHeroAction(action, url, target, fallbackAction, fallbackUrl) {
    const a = action || fallbackAction || 'link';
    const u = String(url || '').trim();
    const t = String(target || '').trim();
    if (a === 'cart') { document.getElementById('cartTrigger')?.click(); return; }
    if (a === 'external') { if (u) window.open(u, '_blank', 'noopener'); else navigateToSiteTarget(fallbackUrl || '#contato'); return; }
    // link/tab
    const resolved = u || (t === 'contato' ? '#contato' : t === 'inicio' ? '#inicio' : t === 'perfil' ? '#tab-perfil' : (t ? `#tab-${t}` : (fallbackUrl || '#contato')));
    navigateToSiteTarget(resolved);
  }
  window.__navigateToSiteTarget = navigateToSiteTarget;

  const primary = document.getElementById('heroPrimaryBtn');
  if (primary) {
    if (c.hero?.primaryButton) primary.textContent = c.hero.primaryButton;
    const pAction = c.hero?.primaryAction || ((String(c.hero?.primaryButtonUrl || '').startsWith('http')) ? 'external' : 'link');
    const pUrl = c.hero?.primaryButtonUrl || '#contato';
    primary.setAttribute('href', pAction === 'external' ? pUrl : (pUrl || '#contato'));
    primary.onclick = (e) => { e.preventDefault(); runHeroAction(pAction, c.hero?.primaryButtonUrl, c.hero?.primaryTarget, 'link', '#contato'); };
  }
  const secondary = document.getElementById('heroSecondaryBtn');
  if (secondary) {
    if (c.hero?.secondaryButton) secondary.textContent = c.hero.secondaryButton;
    const sAction = c.hero?.secondaryAction || ((String(c.hero?.secondaryButtonUrl || '').includes('cart')) ? 'cart' : (String(c.hero?.secondaryButtonUrl || '').startsWith('http') ? 'external' : 'link'));
    const sUrl = c.hero?.secondaryButtonUrl || '#';
    if (secondary.tagName === 'A') secondary.setAttribute('href', sAction === 'cart' ? '#' : (sUrl || '#contato'));
    secondary.onclick = (e) => { e.preventDefault(); runHeroAction(sAction, c.hero?.secondaryButtonUrl, c.hero?.secondaryTarget, 'cart', '#contato'); };
  }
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
  // sections text
  setText('featuresEyebrow', c.featuresSection?.eyebrow || 'Por que nos escolher');
  setText('featuresTitle', c.featuresSection?.title || 'Atendimento que faz a diferenca');
  setText('featuresSubtitle', c.featuresSection?.subtitle || 'Trabalhamos com foco em qualidade, prazo e confianca.');
  const vis = c.visibility || {}; const toggleDisplay = (id, visible) => { const el = document.getElementById(id); if (el) el.style.display = (visible === false) ? 'none' : ''; };
  toggleDisplay('heroCard', vis.heroCard); toggleDisplay('heroStats', vis.stats); toggleDisplay('featuresSection', vis.featuresSection !== false && vis.features !== false);
  toggleDisplay('featuresGrid', vis.featuresGrid !== false); toggleDisplay('contactCtaCard', vis.contactCta); toggleDisplay('contactSocialLinks', vis.social); toggleDisplay('footerSocialLinks', vis.social); toggleDisplay('footerLinks', vis.footerLinks);
  setText('footerCopyright', c.footer?.copyright); setText('footerNote', c.footer?.note); renderFooterLinks(c.footer?.links);
  applyIntroSettings(c);
  renderCustomTabs(c.customTabs || []);
  applySiteTabsConfig(c.siteTabs || []);
  applyProfilePageConfig();
}

function applySiteTabsConfig(siteTabs) {
  const c = (typeof _cachedContent !== "undefined" && _cachedContent) ? _cachedContent : {};
  const custom = Array.isArray(c.customTabs) ? c.customTabs : [];
  const defaults = [
    { id: "inicio", label: "Inicio", enabled: true },
    { id: "perfil", label: "Meu perfil", enabled: true }
  ];
  const known = [
    ...defaults,
    ...custom.filter(t => t && t.id && t.id !== 'inicio' && t.id !== 'perfil').map(t => ({ id: String(t.id), label: String(t.name || 'Aba'), enabled: t.enabled !== false }))
  ];
  const src = Array.isArray(siteTabs) && siteTabs.length ? siteTabs : [];
  const arr = [];
  src.forEach(t => {
    const k = known.find(x => x.id === String(t?.id || ''));
    if (!k || arr.some(x => x.id === k.id)) return;
    arr.push({ id: k.id, label: String(t.label || k.label), enabled: t.enabled !== false });
  });
  known.forEach(k => { if (!arr.some(x => x.id === k.id)) arr.push({ ...k }); });

  const nav = document.getElementById("navTabs");
  if (!nav) return;

  // Ensure nav buttons exist for custom tabs (besides fixed ones)
  arr.forEach(cfg => {
    let btn = nav.querySelector(`.nav-tab[data-tab="${CSS.escape(cfg.id)}"]`);
    if (!btn && cfg.id !== 'inicio' && cfg.id !== 'perfil') {
      btn = document.createElement('button');
      btn.className = 'nav-tab';
      btn.setAttribute('data-tab', cfg.id);
      btn.setAttribute('data-dynamic-tab', '1');
      btn.type = 'button';
      btn.textContent = cfg.label;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const b = nav.querySelector(`.nav-tab[data-tab="${CSS.escape(cfg.id)}"]`);
        document.querySelectorAll('.nav-tab[data-tab]').forEach(x => x.classList.toggle('active', x === b));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + cfg.id));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (typeof window.__closeMobileMenu === 'function') window.__closeMobileMenu(); else { const mn=document.getElementById('mainNav'); const mt=document.getElementById('menuToggle'); if(mn) mn.classList.remove('open'); if(mt) mt.setAttribute('aria-expanded','false'); }
        if (cfg.id === 'perfil') { try { updateProfileSessionUI(loadBuyerProfile()); } catch (_) {} }
      });
      nav.appendChild(btn);
    }
  });

  // Reorder/rename/toggle tabs in configured order
  arr.forEach(cfg => {
    const btn = nav.querySelector(`.nav-tab[data-tab="${CSS.escape(cfg.id)}"]`);
    const panel = document.getElementById(`tab-${cfg.id}`);
    if (btn) {
      btn.textContent = cfg.label;
      btn.style.display = cfg.enabled ? "" : "none";
      btn.disabled = !cfg.enabled;
      btn.setAttribute("aria-hidden", cfg.enabled ? "false" : "true");
      nav.appendChild(btn);
    }
    if (panel) {
      panel.classList.toggle("is-disabled-tab", !cfg.enabled);
      if (!cfg.enabled) panel.classList.remove("active");
    }
  });

  // hide buttons for tabs that no longer exist
  nav.querySelectorAll('.nav-tab[data-tab]').forEach(btn => {
    const id = btn.getAttribute('data-tab');
    if (!arr.some(t => t.id === id)) btn.style.display = 'none';
  });

  // Ensure an enabled tab is active
  const active = nav.querySelector('.nav-tab[data-tab].active:not([style*="display: none"])');
  if (!active) {
    const first = arr.find(t => t.enabled);
    if (first) {
      const btn = nav.querySelector(`.nav-tab[data-tab="${CSS.escape(first.id)}"]`);
      nav.querySelectorAll('.nav-tab[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${first.id}`));
    }
  }

  // Hide CTA buttons pointing to disabled tabs
  document.querySelectorAll('[data-tab-link]').forEach(el => {
    const target = el.getAttribute('data-tab-link');
    const cfg = arr.find(t => t.id === target);
    if (cfg && !cfg.enabled) el.style.display = 'none';
    else if (cfg) el.style.display = '';
  });
}

function applyCardStyle(style) {
  const card = document.getElementById('heroCard'); if (!card) return;
  const s = { ...(window.CARD_STYLE_DEFAULTS || {}), ...(style || {}) };
  card.style.background = `linear-gradient(180deg, ${s.backgroundStart}, ${s.backgroundEnd})`;
  card.style.borderColor = s.borderColor;
  card.style.borderWidth = (Number(s.borderWidth) || 0) + 'px';
  card.style.borderStyle = 'solid';
  card.style.borderRadius = (Number(s.borderRadius) || 0) + 'px';
  const title = document.getElementById('heroCardTitle'); if (title) title.style.color = s.titleColor;
  const text = document.getElementById('heroCardText'); if (text) text.style.color = s.textColor;
  const status = document.getElementById('heroCardStatus'); if (status) { status.style.color = s.statusColor; status.style.background = s.statusBackground; status.style.borderColor = s.statusBorderColor; }
  const dot = document.getElementById('heroCardStatusDot'); if (dot) dot.style.background = s.statusDotColor;
  const footer = document.getElementById('heroCardFooter'); if (footer) footer.style.color = s.footerColor;
  card.style.setProperty('--card-check-color', s.checkColor); card.style.setProperty('--card-check-bg', s.checkBackground);
  card.style.setProperty('--card-check-text', s.checkTextColor); card.style.setProperty('--card-avatar-border', s.avatarBorderColor);
}
function renderChecklist(items) {
  const list = document.getElementById('heroCardChecklist') || document.getElementById('heroCheckList');
  if (!list) return;
  const arr = Array.isArray(items) ? items : [];
  list.innerHTML = arr.map(item => {
    const iconImage = String(item?.iconImage || '').trim();
    const iconText = String(item?.icon || '✓').trim() || '✓';
    const icon = iconImage
      ? `<span class="check-icon has-image"><img src="${escapeHtml(iconImage)}" alt="" class="check-icon-img"></span>`
      : `<span class="check-icon" aria-hidden="true">${escapeHtml(iconText)}</span>`;
    return `<li>${icon}<span class="check-text">${escapeHtml(item?.text || '')}</span></li>`;
  }).join('');
}
function renderAvatars(items) {
  const wrap = document.getElementById('heroCardAvatars') || document.getElementById('heroAvatars');
  if (!wrap) return;
  const arr = Array.isArray(items) ? items : [];
  const palette = ['#3b82f6','#10b981','#f59e0b','#8b5cf6','#ef4444','#06b6d4'];
  wrap.innerHTML = arr.map((a, i) => {
    const img = String(a?.image || '').trim();
    const label = String(a?.initial || a?.label || '').trim().slice(0, 2) || String.fromCharCode(65 + (i % 26));
    const bg = String(a?.color || '').trim() || palette[i % palette.length];
    const styleParts = [];
    if (i === 0) styleParts.push('margin-left:0');
    if (!img) styleParts.push(`background:${bg}`);
    const style = styleParts.length ? ` style="${styleParts.join(';')}"` : '';
    if (img) return `<span class="avatar has-image"${style}><img src="${escapeHtml(img)}" alt="${escapeHtml(label || 'Avatar')}" class="avatar-img"></span>`;
    return `<span class="avatar"${style} aria-hidden="true">${escapeHtml(label)}</span>`;
  }).join('');
  wrap.style.display = arr.length ? 'flex' : 'none';
  const footer = wrap.closest('.hero-card-footer');
  if (footer) footer.style.display = (arr.length || (document.getElementById('heroCardFooter')?.textContent || '').trim()) ? 'flex' : 'none';
}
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
  const arr = Array.isArray(tabs) ? tabs.filter(t => t && (t.name || '').trim()) : [];
  const existing = navTabs ? Array.from(navTabs.querySelectorAll('[data-dynamic-tab="1"]')) : [];
  existing.forEach(n => n.remove());
  const container = document.getElementById('customTabSections') || document.getElementById('customTabPanels');
  const panelMode = !!document.querySelector('.tab-panel') || (container && container.id === 'customTabPanels');

  if (navTabs) {
    arr.forEach(t => {
      const tabKey = String(t.id || t.slug || slugifyTab(t.name));
      if (panelMode) {
        let btn = navTabs.querySelector(`.nav-tab[data-tab="${CSS.escape(tabKey)}"]`);
        if (!btn) {
          btn = document.createElement('button');
          btn.className = 'nav-tab';
          btn.type = 'button';
          btn.setAttribute('data-tab', tabKey);
          btn.setAttribute('data-dynamic-tab', '1');
          btn.textContent = t.name;
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            const b = navTabs.querySelector(`.nav-tab[data-tab="${CSS.escape(tabKey)}"]`);
            document.querySelectorAll('.nav-tab[data-tab]').forEach(x => x.classList.toggle('active', x === b));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tabKey));
            window.scrollTo({ top: 0, behavior: 'smooth' });
            if (typeof window.__closeMobileMenu === 'function') window.__closeMobileMenu();
            if (tabKey === 'perfil') { try { updateProfileSessionUI(loadBuyerProfile()); } catch (_) {} }
          });
          navTabs.appendChild(btn);
        }
      } else {
        const a = document.createElement('a');
        a.className = 'nav-link nav-tab-link';
        a.href = `#tab-${escapeHtml(tabKey)}`;
        a.dataset.tabTarget = t.id;
        a.dataset.dynamicTab = '1';
        a.textContent = t.name;
        navTabs.appendChild(a);
      }
    });
  }

  if (!container) return;
  container.innerHTML = arr.map(t => {
    const tabKey = String(t.id || t.slug || slugifyTab(t.name));
    const blocks = Array.isArray(t.blocks) ? t.blocks : [];
    const bg = t.backgroundImage ? ` style="--tab-bg:url('${String(t.backgroundImage).replace(/'/g, "\\'")}')"` : '';
    const bgClass = t.backgroundImage ? ' has-bg' : '';
    const inner = `<div class="container"><div class="section-head"><p class="eyebrow">Conteúdo</p><h2>${escapeHtml(t.name)}</h2></div><div class="tab-blocks">${blocks.map(b => renderTabBlock(b, t.id)).join('') || '<p class="content-empty">Nenhum bloco nesta aba ainda.</p>'}</div></div>`;
    if (panelMode) {
      return `<section class="tab-panel custom-tab-section${bgClass}" id="tab-${escapeHtml(tabKey)}" data-tab-id="${escapeHtml(String(t.id || ''))}" data-tab-panel="1"${bg}>${inner}</section>`;
    }
    return `<section class="section section-alt custom-tab-section${bgClass}" id="tab-${escapeHtml(tabKey)}" data-tab-id="${escapeHtml(String(t.id || ''))}"${bg}>${inner}</section>`;
  }).join('');
  bindStoreForms(container);
}
function resolveEmbedUrl(url) { const raw = String(url || '').trim(); if (!raw) return null; const yt = raw.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/); if (yt) return { type: 'youtube', src: `https://www.youtube.com/embed/${yt[1]}` }; const vimeo = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/); if (vimeo) return { type: 'vimeo', src: `https://player.vimeo.com/video/${vimeo[1]}` }; const drive = raw.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/); if (drive) return { type: 'gdrive', src: `https://drive.google.com/file/d/${drive[1]}/preview` }; if (/\.mp4(\?|#|$)/i.test(raw)) return { type: 'video', src: raw }; return { type: 'iframe', src: raw }; }

function renderTabBlock(block, tabId) {
  const b = block || {}; const type = b.type || 'text';
  if (type === 'heading') return `<h3 class="content-heading">${escapeHtml(b.value || '')}</h3>`;
  if (type === 'text') return `<p class="content-text">${escapeHtml(b.value || '').replace(/\n/g,'<br>')}</p>`;
  if (type === 'image') {
    const url = String(b.url || '').trim(); if (!url) return '';
    const cap = b.caption ? `<figcaption class="content-caption">${escapeHtml(b.caption)}</figcaption>` : '';
    const w = Number(b.width || 0) || 0;
    const h = Number(b.height || 0) || 0;
    const fit = (b.fit === 'contain') ? 'contain' : 'cover';
    const wrapStyle = [w ? `max-width:${w}px` : '', h ? `height:${h}px` : ''].filter(Boolean).join(';');
    const imgStyle = [w ? `width:100%` : '', h ? `height:100%` : '', `object-fit:${fit}`].filter(Boolean).join(';');
    return `<figure class="content-image-wrap"${wrapStyle ? ` style="${wrapStyle}"` : ''}><img class="content-image" src="${escapeHtml(url)}" alt="${escapeHtml(b.caption || 'Imagem')}" loading="lazy"${imgStyle ? ` style="${imgStyle}"` : ''}>${cap}</figure>`;
  }
  if (type === 'gallery') {
    const urls = Array.isArray(b.urls) ? b.urls : String(b.urls || '').split('\n').map(s=>s.trim()).filter(Boolean);
    if (!urls.length) return '';
    const h = Number(b.height || 0) || 0;
    const fit = (b.fit === 'contain') ? 'contain' : 'cover';
    const imgStyle = [h ? `height:${h}px` : '', `object-fit:${fit}`, 'width:100%', 'display:block', 'border-radius:12px'].join(';');
    return `<div class="content-gallery">${urls.map(u => `<img src="${escapeHtml(u)}" alt="Imagem" loading="lazy" style="${imgStyle}">`).join('')}</div>`;
  }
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
    const id = String(it.id);
    const qty = cartQty(id);
    const inCart = qty > 0;
    const h = Number(it.imageHeight || 0) || 0;
    const fit = (it.imageFit === 'contain') ? 'contain' : 'cover';
    const mediaStyle = h ? ` style="height:${h}px;aspect-ratio:auto;"` : '';
    const imgStyle = ` style="width:100%;height:100%;object-fit:${fit};"`;
    const img = it.image
      ? `<div class="store-item-media"${mediaStyle}><img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.name || 'Item')}" loading="lazy"${imgStyle}></div>`
      : `<div class="store-item-media store-item-media--empty"${mediaStyle}>🛍️</div>`;
    const priceVal = normalizePrice(it.price);
    const price = (showPrice && (it.price !== undefined && it.price !== null && String(it.price).trim() !== ''))
      ? `<div class="store-item-price">${escapeHtml(priceVal > 0 ? fmtBRL(priceVal) : String(it.price))}</div>` : '';
    const desc = it.description ? `<p class="store-item-desc">${escapeHtml(it.description)}</p>` : '';
    const cat = it.category ? `<span class="store-item-cat">${escapeHtml(it.category)}</span>` : '';
    const safeId = escapeHtml(id);
    const action = inCart ? `
        <div class="card-purchase-row in-cart" style="margin-top:10px;">
          <span class="in-cart-label"><span class="in-cart-dot" aria-hidden="true"></span>No carrinho</span>
          <div class="qty-control" aria-label="Controle de quantidade">
            <button type="button" class="qty-btn" data-dec="${safeId}" aria-label="Diminuir quantidade">−</button>
            <span class="qty-value" aria-live="polite">${qty}</span>
            <button type="button" class="qty-btn qty-btn-plus" data-inc="${safeId}" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>` : `
        <button type="button" class="btn-primary btn-sm store-buy-btn" data-add="${safeId}">+ Adicionar ao carrinho</button>`;
    const bg = String(it.bgImage || '').trim();
    const cardStyle = bg ? ` style="--store-item-bg-image:url('${escapeHtml(bg).replace(/'/g, "\\'")}')"` : '';
    return `<article class="store-item ${inCart ? 'is-in-cart' : ''}${bg ? ' has-bg-image' : ''}" data-store-item="${safeId}"${cardStyle}>
      ${img}
      <div class="store-item-body">
        ${cat}
        <h4 class="store-item-name">${escapeHtml(it.name || 'Item')}</h4>
        ${desc}
        ${price}
        ${action}
      </div>
    </article>`;
  }).join('')}</div>`;
}
function bindStoreForms(container) {
  if (!container) return;
  container.querySelectorAll('[data-add]').forEach(btn => {
    if (btn.dataset.boundAdd === '1' || btn.dataset.boundCartAdd === '1') return; btn.dataset.boundAdd = '1';
    btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add')));
  });
  container.querySelectorAll('[data-inc]').forEach(btn => {
    if (btn.dataset.boundInc === '1' || btn.dataset.boundCartInc === '1') return; btn.dataset.boundInc = '1';
    btn.addEventListener('click', () => addToCart(btn.getAttribute('data-inc')));
  });
  container.querySelectorAll('[data-dec]').forEach(btn => {
    if (btn.dataset.boundDec === '1' || btn.dataset.boundCartDec === '1') return; btn.dataset.boundDec = '1';
    btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-dec')));
  });
}
function getTabNameById(tabId) { const tabs = (_cachedContent && Array.isArray(_cachedContent.customTabs)) ? _cachedContent.customTabs : []; const t = tabs.find(x => x && String(x.id) === String(tabId)); return t ? t.name : ''; }

async function createOrder(order) {
  if (window.Store && typeof window.Store.createOrder === 'function') {
    try {
      const saved = await window.Store.createOrder(order);
      const orders = await loadOrders();
      orders.unshift({ ...order, ...(saved || {}) });
      saveOrders(orders);
      return saved || order;
    } catch (e) { console.warn('Store.createOrder falhou, usando localStorage', e); }
  }
  const orders = await loadOrders();
  orders.unshift(order);
  saveOrders(orders);
  return order;
}
const CATALOG_ORDERS_KEY = 'catalog_orders_v1';
const catalogState = { search: '', category: 'Todos', cart: loadCatalogCart(), couponCode: '' };
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtBRL = (n) => BRL.format(Number(n) || 0);

function loadCatalogCart() {
  try {
    const raw = localStorage.getItem(CATALOG_CART_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean = {};
    for (const [id, qty] of Object.entries(parsed)) {
      const n = Math.floor(Number(qty));
      if (id && Number.isFinite(n) && n > 0) clean[id] = n;
    }
    return clean;
  } catch { return {}; }
}
function saveCatalogCart() { localStorage.setItem(CATALOG_CART_KEY, JSON.stringify(catalogState.cart)); }
function getStoreBuyableItems() {
  const items = (_cachedContent && Array.isArray(_cachedContent.storeItems)) ? _cachedContent.storeItems : [];
  return items.filter(it => it && it.active !== false).map(it => ({
    id: String(it.id),
    name: it.name || 'Item',
    category: it.category || getTabNameById(it.tabId) || 'Loja',
    price: it.price ?? 0,
    description: it.description || '',
    details: it.description || '',
    image: it.image || '',
    rating: Number(it.rating || 5),
    reviewsCount: Number(it.reviewsCount || 0),
    reviews: Array.isArray(it.reviews) ? it.reviews : [],
    _source: 'store',
    tabId: it.tabId || ''
  }));
}
function getCatalogDisplayServices() {
  const services = Array.isArray(_cachedServices) && _cachedServices.length ? _cachedServices : (window.DEFAULT_SERVICES_FALLBACK || []);
  return services.map(s => ({ ...s, id: s.id || s.name, _source: s._source || 'service' }));
}
function getAllBuyableItems() {
  const map = new Map();
  getCatalogDisplayServices().forEach(s => { if (s && s.id != null) map.set(String(s.id), s); });
  getStoreBuyableItems().forEach(s => { if (s && s.id != null && !map.has(String(s.id))) map.set(String(s.id), s); });
  return Array.from(map.values());
}
// catalog grid shows all buyable items (services + store items), with tab filter support
function getCatalogServices() { return getAllBuyableItems(); }
// cart/lookup resolves both catalog services and store items
function getCatalogService(id) { const key = String(id ?? '').trim(); return getAllBuyableItems().find(s => String(s.id).trim() === key) || null; }

function getCatalogTabs() {
  const c = _cachedContent || {};
  const tabs = Array.isArray(c.customTabs) ? c.customTabs : [];
  const items = getAllBuyableItems();
  const used = new Set(items.map(it => String(it.tabId || '')).filter(Boolean));
  const opts = [];
  tabs.forEach(t => {
    if (!t || t.enabled === false) return;
    const id = String(t.id || '');
    if (used.has(id)) opts.push({ id, label: t.name || 'Aba' });
  });
  used.forEach(id => {
    if (!opts.find(o => o.id === id)) opts.push({ id, label: getTabNameById(id) || 'Aba' });
  });
  return [{ id: 'all', label: 'Todas as salas/abas' }, ...opts];
}
function cartQty(id) { const key = String(id ?? '').trim(); return Number(catalogState.cart[key] || 0); }
function cartTotalQty() { return Object.values(catalogState.cart).reduce((sum, q) => sum + (Number(q) || 0), 0); }
function normalizePrice(value) {
  if (typeof value === 'number') return value;
  const s = String(value ?? '').trim();
  if (!s) return 0;
  // handle "29,90" or "R$ 29,90"
  const cleaned = s.replace(/[^0-9,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}
function cartSubtotalValue() {
  return Object.entries(catalogState.cart).reduce((sum, [id, q]) => {
    const s = getCatalogService(id);
    return sum + (s ? normalizePrice(s.price) * (Number(q) || 0) : 0);
  }, 0);
}
function cartTotalValue() { return getCartPricing().total; }

function getCheckoutConfig() {
  const c = _cachedContent || {};
  const cc = c.checkout || {};
  return {
    requireName: cc.requireName !== false,
    askContact: cc.askContact === true,
    requireContact: cc.askContact === true && cc.requireContact === true,
    nameLabel: String(cc.nameLabel || 'Nome').trim() || 'Nome',
    contactLabel: String(cc.contactLabel || 'WhatsApp / contato').trim() || 'WhatsApp / contato',
    namePlaceholder: String(cc.namePlaceholder || 'Seu nome').trim() || 'Seu nome',
    contactPlaceholder: String(cc.contactPlaceholder || '(00) 00000-0000').trim() || '(00) 00000-0000'
  };
}

function normalizeCoupon(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const code = String(raw.code || '').trim().toUpperCase();
  if (!code) return null;
  const type = raw.type === 'fixed' ? 'fixed' : 'percent';
  const value = Math.max(0, Number(raw.value || 0) || 0);
  const minSubtotal = Math.max(0, Number(raw.minSubtotal || 0) || 0);
  const active = raw.active !== false;
  return { code, type, value, minSubtotal, active };
}
function getCoupons() {
  const list = Array.isArray((_cachedContent || {}).coupons) ? _cachedContent.coupons : [];
  return list.map(normalizeCoupon).filter(Boolean);
}
function findCoupon(code) {
  const needle = String(code || '').trim().toUpperCase();
  if (!needle) return null;
  return getCoupons().find(c => c.code === needle) || null;
}
function computeCouponDiscount(subtotal, coupon) {
  if (!coupon || !coupon.active) return { ok:false, amount:0, reason:'Cupom inválido ou inativo.' };
  if (coupon.value <= 0) return { ok:false, amount:0, reason:'Cupom inválido.' };
  if (subtotal <= 0) return { ok:false, amount:0, reason:'Adicione itens ao carrinho.' };
  if (coupon.minSubtotal > 0 && subtotal < coupon.minSubtotal) return { ok:false, amount:0, reason:'Valor minimo para este cupom: ' + fmtBRL(coupon.minSubtotal) + '.' };
  let amount = coupon.type === 'fixed' ? coupon.value : subtotal * (coupon.value / 100);
  amount = Math.max(0, Math.min(subtotal, amount));
  if (amount <= 0) return { ok:false, amount:0, reason:'Cupom nao aplicavel.' };
  return { ok:true, amount, reason:'' };
}
function getCartPricing() {
  const subtotal = cartSubtotalValue();
  const code = String(catalogState.couponCode || '').trim().toUpperCase();
  const coupon = code ? findCoupon(code) : null;
  const calc = coupon ? computeCouponDiscount(subtotal, coupon) : { ok:false, amount:0, reason:'' };
  const discount = calc.ok ? calc.amount : 0;
  const total = Math.max(0, subtotal - discount);
  return { subtotal, discount, total, couponCode: code, coupon: calc.ok ? coupon : null, couponError: code ? (coupon ? (calc.ok ? '' : calc.reason) : 'Cupom nao encontrado.') : '' };
}
function cartItemsDetailed() {
  return Object.entries(catalogState.cart).map(([id, qty]) => {
    const service = getCatalogService(id);
    if (!service) return null;
    const quantity = Number(qty) || 0;
    const unit = normalizePrice(service.price);
    return { ...service, quantity, unitPrice: unit, subtotal: unit * quantity };
  }).filter(Boolean);
}
function getCatalogServicesByTab() {
  const all = getCatalogServices();
  if (!catalogState.tab || catalogState.tab === 'all') return all;
  return all.filter(s => String(s.tabId || '') === String(catalogState.tab));
}

function getCatalogCategories() {
  const base = getCatalogServicesByTab();
  const cats = Array.from(new Set(base.map(s => (s.category || s.tag || 'Outros').trim()).filter(Boolean)));
  return ['Todos', ...cats];
}
function getFilteredCatalogServices() {
  const q = catalogState.search.trim().toLowerCase();
  return getCatalogServicesByTab().filter(s => {
    const cat = (s.category || s.tag || 'Outros');
    const matchesCategory = catalogState.category === 'Todos' || cat === catalogState.category;
    const hay = `${s.name || ''} ${s.description || ''} ${cat}`.toLowerCase();
    return matchesCategory && (!q || hay.includes(q));
  });
}

function renderCatalogTabFilter() {
  const sel = document.getElementById('catalogTabFilter');
  if (!sel) return;
  const tabs = getCatalogTabs();
  if (!tabs.some(t => t.id === catalogState.tab)) catalogState.tab = 'all';
  sel.innerHTML = tabs.map(t => `<option value="${escapeHtml(t.id)}"${t.id === catalogState.tab ? ' selected' : ''}>${escapeHtml(t.label)}</option>`).join('');
  sel.onchange = () => {
    catalogState.tab = sel.value || 'all';
    catalogState.category = 'Todos';
    renderCategoryFilters();
    renderServices();
  };
}

function renderCategoryFilters() {
  const wrap = document.getElementById('categoryFilters');
  if (!wrap) return;
  const cats = getCatalogCategories();
  if (!cats.includes(catalogState.category)) catalogState.category = 'Todos';
  const base = getCatalogServicesByTab();
  wrap.innerHTML = cats.map(cat => {
    const active = cat === catalogState.category ? 'active' : '';
    const count = cat === 'Todos' ? base.length : base.filter(s => (s.category || s.tag || 'Outros') === cat).length;
    return `<button type="button" class="filter-pill ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)} <span class="pill-count">${count}</span></button>`;
  }).join('');
  wrap.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => {
    catalogState.category = btn.getAttribute('data-category') || 'Todos';
    renderCategoryFilters();
    renderServices();
  }));
}

function renderServices() {
  const grid = document.getElementById('servicesGrid');
  if (!grid) return;
  renderCatalogTabFilter();
  renderCategoryFilters();
  const list = getFilteredCatalogServices();
  const results = document.getElementById('resultsCount');
  if (results) results.textContent = `${list.length} ${list.length === 1 ? 'item' : 'itens'}`;

  const empty = document.getElementById('emptyState');
  if (!list.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'flex';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = list.map(service => buildServiceCard(service)).join('');
  grid.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add'))));
  grid.querySelectorAll('[data-inc]').forEach(btn => btn.addEventListener('click', () => addToCart(btn.getAttribute('data-inc'))));
  grid.querySelectorAll('[data-dec]').forEach(btn => btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-dec'))));
  grid.querySelectorAll('[data-details]').forEach(btn => btn.addEventListener('click', () => openInfoModal(btn.getAttribute('data-details'), 'details')));
}
function buildServiceCard(service) {
  const id = String(service.id || service.name || uid());
  const qty = cartQty(id);
  const inCart = qty > 0;
  const category = escapeHtml(service.category || service.tag || 'Servico');
  const name = escapeHtml(service.name || 'Servico');
  const desc = escapeHtml(service.description || '');
  const priceNum = normalizePrice(service.price);
  const price = escapeHtml(priceNum > 0 ? fmtBRL(priceNum) : (service.price || 'Sob consulta'));
  const rating = Number(service.rating || 5);
  const reviewsCount = Number(service.reviewsCount || (Array.isArray(service.reviews) ? service.reviews.length : 0) || 0);

  const actionHtml = inCart ? `
      <div class="card-purchase-row in-cart">
        <span class="in-cart-label"><span class="in-cart-dot" aria-hidden="true"></span>No carrinho</span>
        <div class="qty-control" aria-label="Controle de quantidade">
          <button type="button" class="qty-btn" data-dec="${escapeHtml(id)}" aria-label="Diminuir quantidade">−</button>
          <span class="qty-value" aria-live="polite">${qty}</span>
          <button type="button" class="qty-btn qty-btn-plus" data-inc="${escapeHtml(id)}" aria-label="Aumentar quantidade">+</button>
        </div>
      </div>` : `
      <div class="card-purchase-row">
        <button type="button" class="btn-primary btn-add" data-add="${escapeHtml(id)}">
          <span class="btn-plus" aria-hidden="true">+</span> Adicionar ao carrinho
        </button>
      </div>`;

  const imgH = Number(service.imageHeight || 0) || 0;
  const imgFit = (service.imageFit === 'contain') ? 'contain' : 'cover';
  const imgStyle = [imgH ? `height:${imgH}px` : 'height:160px', `object-fit:${imgFit}`, 'width:100%', 'display:block', 'border-radius:14px', 'border:1px solid rgba(255,255,255,0.08)', 'background:#0f1726'].join(';');
  const imageHtml = service.image ? `<div class="service-card-media" style="margin:2px 0 14px;"><img src="${escapeHtml(String(service.image))}" alt="${name}" loading="lazy" style="${imgStyle}"></div>` : '';

  return `
    <article class="service-card ${inCart ? 'is-in-cart' : ''}">
      <div class="card-top">
        <span class="card-category">${category}</span>
        <span class="card-price">${price}</span>
      </div>
      ${imageHtml}
      <h3 class="card-title">${name}</h3>
      <p class="card-desc">${desc}</p>
      <div class="card-secondary-actions">
        <button type="button" class="link-action" data-details="${escapeHtml(id)}">Ver detalhes</button>
      </div>
      ${actionHtml}
    </article>`;
}

function addToCart(id) {
  const key = String(id ?? '').trim();
  if (!key) return;
  const service = getCatalogService(key);
  if (!service) {
    console.warn('addToCart: item not found', key, { store: getStoreBuyableItems().length, catalog: getCatalogDisplayServices().length });
    const fb = document.getElementById('checkoutFeedback');
    if (fb) { fb.textContent = 'Não foi possível adicionar este item. Atualize a página (Ctrl+F5) e tente novamente.'; fb.className = 'form-feedback error'; }
    return;
  }
  catalogState.cart[key] = cartQty(key) + 1;
  saveCatalogCart();
  syncCatalogUI();
  pulseCartBadge();
}

function decrementFromCart(id) {
  const key = String(id ?? '').trim();
  if (!key || !catalogState.cart[key]) return;
  const next = cartQty(key) - 1;
  if (next <= 0) delete catalogState.cart[key]; else catalogState.cart[key] = next;
  saveCatalogCart();
  syncCatalogUI();
}
function setCartQty(id, qty) {
  const key = String(id ?? '').trim();
  const n = Math.floor(Number(qty));
  if (!key || !getCatalogService(key)) return;
  if (!Number.isFinite(n) || n <= 0) delete catalogState.cart[key]; else catalogState.cart[key] = n;
  saveCatalogCart();
  syncCatalogUI();
}
function clearCart() { catalogState.cart = {}; saveCatalogCart(); syncCatalogUI(); }

function renderCart() {
  const listEl = document.getElementById('cartItems');
  const emptyEl = document.getElementById('cartEmpty');
  if (!listEl || !emptyEl) return;
  const items = cartItemsDetailed();
  if (!items.length) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'flex';
  } else {
    emptyEl.style.display = 'none';
    listEl.innerHTML = items.map(item => `
      <div class="cart-item">
        <div class="cart-item-top">
          <div class="cart-item-main">
            <span class="cart-item-category">${escapeHtml(item.category || item.tag || 'Servico')}</span>
            <h4 class="cart-item-name">${escapeHtml(item.name || 'Servico')}</h4>
            <p class="cart-item-unit">${fmtBRL(item.unitPrice)} / unidade</p>
          </div>
          <button type="button" class="cart-remove" data-remove="${escapeHtml(String(item.id))}" aria-label="Remover ${escapeHtml(item.name || 'item')}" title="Remover">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="cart-item-bottom">
          <div class="qty-control qty-control-sm">
            <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(String(item.id))}" aria-label="Diminuir quantidade">−</button>
            <span class="qty-value">${item.quantity}</span>
            <button type="button" class="qty-btn qty-btn-plus" data-cart-inc="${escapeHtml(String(item.id))}" aria-label="Aumentar quantidade">+</button>
          </div>
          <div class="cart-item-subtotal">
            <span>Subtotal</span>
            <strong>${fmtBRL(item.subtotal)}</strong>
          </div>
        </div>
      </div>`).join('');

    listEl.querySelectorAll('[data-cart-inc]').forEach(btn => btn.addEventListener('click', () => addToCart(btn.getAttribute('data-cart-inc'))));
    listEl.querySelectorAll('[data-cart-dec]').forEach(btn => btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-cart-dec'))));
    listEl.querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', () => setCartQty(btn.getAttribute('data-remove'), 0)));
  }

  const pricing = getCartPricing();
  const totalQtyEl = document.getElementById('cartTotalQty');
  const subEl = document.getElementById('cartSubtotalValue');
  const discEl = document.getElementById('cartDiscountValue');
  const discRow = document.getElementById('cartDiscountRow');
  const totalValEl = document.getElementById('cartTotalValue');
  const couponLabel = document.getElementById('cartCouponLabel');
  const couponInput = document.getElementById('couponCodeInput');
  const removeCouponBtn = document.getElementById('removeCouponBtn');
  const couponFb = document.getElementById('couponFeedback');

  if (totalQtyEl) totalQtyEl.textContent = String(cartTotalQty());
  if (subEl) subEl.textContent = fmtBRL(pricing.subtotal);
  if (discEl) discEl.textContent = '- ' + fmtBRL(pricing.discount);
  if (discRow) discRow.style.display = (pricing.discount > 0 || !!pricing.couponCode) ? '' : 'none';
  if (couponLabel) couponLabel.textContent = pricing.couponCode ? `(${pricing.couponCode})` : '';
  if (totalValEl) totalValEl.textContent = fmtBRL(pricing.total);
  if (couponInput && document.activeElement !== couponInput) couponInput.value = pricing.couponCode || '';
  if (removeCouponBtn) removeCouponBtn.style.display = pricing.couponCode ? '' : 'none';
  if (couponFb && pricing.couponCode) {
    couponFb.textContent = pricing.coupon ? `Cupom ${pricing.coupon.code} aplicado.` : (pricing.couponError || 'Cupom inválido.');
    couponFb.className = 'form-feedback ' + (pricing.coupon ? 'success' : 'error');
  } else if (couponFb && !pricing.couponCode) {
    couponFb.textContent = '';
    couponFb.className = 'form-feedback';
  }

  applyCheckoutConfigUI();
}

function renderHeaderCart() {
  const count = cartTotalQty();
  const badge = document.getElementById('cartBadge');
  const heroCount = document.getElementById('heroCartCount');
  const trigger = document.getElementById('cartTrigger');
  if (badge) badge.textContent = String(count);
  if (heroCount) heroCount.textContent = String(count);
  if (trigger) trigger.classList.toggle('has-items', count > 0);
}
function pulseCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  badge.classList.remove('pulse');
  void badge.offsetWidth;
  badge.classList.add('pulse');
}
function refreshStoreBlocksUI() {
  document.querySelectorAll('[data-store-item]').forEach(card => {
    const id = card.getAttribute('data-store-item');
    if (!id) return;
    const qty = cartQty(id);
    const inCart = qty > 0;
    card.classList.toggle('is-in-cart', inCart);
    const actionHost = card.querySelector('.store-item-body');
    if (!actionHost) return;
    // replace last action area (button or qty row)
    const existingBtn = actionHost.querySelector(':scope > .store-buy-btn, :scope > .card-purchase-row');
    const html = inCart ? `
        <div class="card-purchase-row in-cart" style="margin-top:10px;">
          <span class="in-cart-label"><span class="in-cart-dot" aria-hidden="true"></span>No carrinho</span>
          <div class="qty-control" aria-label="Controle de quantidade">
            <button type="button" class="qty-btn" data-dec="${escapeHtml(id)}" aria-label="Diminuir quantidade">−</button>
            <span class="qty-value" aria-live="polite">${qty}</span>
            <button type="button" class="qty-btn qty-btn-plus" data-inc="${escapeHtml(id)}" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>` : `<button type="button" class="btn-primary btn-sm store-buy-btn" data-add="${escapeHtml(id)}">+ Adicionar ao carrinho</button>`;
    if (existingBtn) existingBtn.outerHTML = html; 
  });
  // bind events for refreshed controls
  document.querySelectorAll('[data-store-item] [data-add], [data-store-item] [data-inc], [data-store-item] [data-dec]').forEach(btn => {
    const key = 'boundCart' + (btn.hasAttribute('data-add') ? 'Add' : btn.hasAttribute('data-inc') ? 'Inc' : 'Dec');
    const altKey = btn.hasAttribute('data-add') ? 'boundAdd' : btn.hasAttribute('data-inc') ? 'boundInc' : 'boundDec';
    if (btn.dataset[key] === '1' || btn.dataset[altKey] === '1') return; btn.dataset[key] = '1';
    const attr = btn.hasAttribute('data-add') ? 'data-add' : btn.hasAttribute('data-inc') ? 'data-inc' : 'data-dec';
    const id = btn.getAttribute(attr);
    btn.addEventListener('click', () => { if (attr === 'data-dec') decrementFromCart(id); else addToCart(id); });
  });
}
function syncCatalogUI() { renderHeaderCart(); renderCart(); renderServices(); refreshStoreBlocksUI(); }

function openInfoModal(serviceId, mode) {
  const service = getCatalogService(serviceId);
  if (!service) return;
  const overlay = document.getElementById('infoOverlay');
  const title = document.getElementById('infoTitle');
  const eyebrow = document.getElementById('infoEyebrow');
  const body = document.getElementById('infoBody');
  if (!overlay || !title || !eyebrow || !body) return;

  const category = escapeHtml(service.category || service.tag || 'Servico');
  const name = escapeHtml(service.name || 'Servico');
  const priceNum = normalizePrice(service.price);
  const price = escapeHtml(priceNum > 0 ? fmtBRL(priceNum) : (service.price || 'Sob consulta'));
  const details = escapeHtml(service.details || service.description || 'Sem detalhes adicionais.');
  const rating = Number(service.rating || 5);
  const reviewsCount = Number(service.reviewsCount || (Array.isArray(service.reviews) ? service.reviews.length : 0) || 0);
  const reviews = Array.isArray(service.reviews) ? service.reviews : [];

  if (mode === 'reviews') {
    eyebrow.textContent = 'Avaliacoes';
    title.textContent = service.name || 'Servico';
    const stars = renderStars(rating);
    const reviewsHtml = reviews.map(r => `
      <div class="review-item">
        <div class="review-item-head"><strong>${escapeHtml(r.name || 'Cliente')}</strong><span class="review-stars-sm">★★★★★</span></div>
        <p>${escapeHtml(r.text || r.comment || '')}</p>
      </div>`).join('');
    body.innerHTML = `
      <div class="info-meta-row"><span class="card-category">${category}</span><span class="card-price">${price}</span></div>
      <div class="rating-summary">
        <div class="rating-score">${rating.toFixed(1)}</div>
        <div><div class="rating-stars" aria-label="Nota ${rating} de 5">${stars}</div><p class="rating-count">${reviewsCount || reviews.length} avaliacoes</p></div>
      </div>
      <div class="reviews-list">${reviewsHtml || '<p class="muted">Ainda nao ha avaliacoes para este servico.</p>'}</div>`;
  } else {
    eyebrow.textContent = 'Detalhes do servico';
    title.textContent = service.name || 'Servico';
    body.innerHTML = `
      <div class="info-meta-row"><span class="card-category">${category}</span><span class="card-price">${price}</span></div>
      <p class="info-desc">${details}</p>
      <div class="info-box">
        <div class="info-box-row"><span>Categoria</span><strong>${category}</strong></div>
        <div class="info-box-row"><span>Preco unitario</span><strong class="price-green">${price}</strong></div>
        <div class="info-box-row"><span>Avaliacao</span><strong>${rating.toFixed(1)} / 5 (${reviewsCount || reviews.length})</strong></div>
      </div>`;
  }
  overlay.classList.add('show');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}
function closeInfoModal() {
  const overlay = document.getElementById('infoOverlay');
  if (!overlay) return;
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden', 'true');
  releaseBodyLock();
}
function renderStars(rating) {
  const full = Math.floor(rating); const half = rating - full >= 0.5; let out = '';
  for (let i = 0; i < 5; i++) {
    if (i < full) out += '<span class="star full">★</span>';
    else if (i === full && half) out += '<span class="star half">★</span>';
    else out += '<span class="star empty">★</span>';
  }
  return out;
}

function openCart() {
  const overlay = document.getElementById('cartOverlay');
  const trigger = document.getElementById('cartTrigger');
  if (!overlay) return;
  overlay.classList.add('show');
  overlay.setAttribute('aria-hidden', 'false');
  if (trigger) trigger.setAttribute('aria-expanded', 'true');
  document.body.classList.add('modal-open');
  renderCart();
  document.getElementById('cartClose')?.focus?.({ preventScroll: true });
}
function closeCart() {
  const overlay = document.getElementById('cartOverlay');
  const trigger = document.getElementById('cartTrigger');
  if (!overlay) return;
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden', 'true');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
  releaseBodyLock();
}
function releaseBodyLock() {
  const cartOpen = document.getElementById('cartOverlay')?.classList.contains('show');
  const infoOpen = document.getElementById('infoOverlay')?.classList.contains('show');
  const successOpen = document.getElementById('successOverlay')?.classList.contains('show');
  if (!cartOpen && !infoOpen && !successOpen) document.body.classList.remove('modal-open');
}

function applyCheckoutConfigUI() {
  const cfg = getCheckoutConfig();
  const nameWrap = document.getElementById('checkoutNameField');
  const contactWrap = document.getElementById('checkoutContactField');
  const nameLabel = document.getElementById('buyerNameLabel');
  const contactLabel = document.getElementById('buyerContactLabel');
  const nameInput = document.getElementById('buyerId');
  const contactInput = document.getElementById('buyerContact');
  const hint = document.getElementById('checkoutHint');
  if (nameWrap) nameWrap.style.display = cfg.requireName ? '' : 'none';
  if (contactWrap) contactWrap.style.display = cfg.askContact ? '' : 'none';
  if (nameLabel) nameLabel.innerHTML = `${escapeHtml(cfg.nameLabel)} ${cfg.requireName ? '<span class="req">*</span>' : '<span class="muted-inline">(opcional)</span>'}`;
  if (contactLabel) contactLabel.textContent = cfg.contactLabel + (cfg.requireContact ? ' *' : ' (opcional)');
  if (nameInput) nameInput.placeholder = cfg.namePlaceholder;
  if (contactInput) contactInput.placeholder = cfg.contactPlaceholder;
  if (hint) hint.textContent = (cfg.requireName || cfg.askContact) ? 'Seus dados sao solicitados so na confirmacao do pedido.' : 'Confira os itens e finalize o pedido.';
}

function applyCouponFromInput() {
  const input = document.getElementById('couponCodeInput');
  const fb = document.getElementById('couponFeedback');
  const code = String(input?.value || '').trim().toUpperCase();
  catalogState.couponCode = code;
  const pricing = getCartPricing();
  if (fb) {
    fb.textContent = code ? (pricing.coupon ? `Cupom ${pricing.coupon.code} aplicado.` : (pricing.couponError || 'Cupom inválido.')) : '';
    fb.className = 'form-feedback ' + (pricing.coupon ? 'success' : (code ? 'error' : ''));
  }
  syncCatalogUI();
}

function removeCoupon() {
  catalogState.couponCode = '';
  const input = document.getElementById('couponCodeInput');
  const fb = document.getElementById('couponFeedback');
  if (input) input.value = '';
  if (fb) { fb.textContent = ''; fb.className = 'form-feedback'; }
  syncCatalogUI();
}

async function handleCheckout() {
  const feedback = document.getElementById('checkoutFeedback');
  const cfg = getCheckoutConfig();
  const buyerInput = document.getElementById('buyerId');
  const contactInput = document.getElementById('buyerContact');
  let buyer = (buyerInput?.value || '').trim();
  let contact = (contactInput?.value || '').trim();
  const items = cartItemsDetailed();
  if (feedback) { feedback.textContent = ''; feedback.className = 'form-feedback'; }
  if (!items.length) { if (feedback) { feedback.textContent = 'Seu carrinho está vazio. Adicione um item antes de finalizar.'; feedback.classList.add('error'); } return; }

  // Obrigatório estar logado para comprar
  const profile = loadBuyerProfile();
  const logged = isProfileSessionActive(profile);
  if (!logged) {
    if (feedback) { feedback.textContent = 'Faça login no Meu perfil para finalizar a compra.'; feedback.classList.add('error'); }
    closeCart();
    if (typeof window.__activateTab === 'function') window.__activateTab('perfil');
    else { const btn = document.querySelector('.nav-tab[data-tab="perfil"]'); if (btn) btn.click(); }
    try { updateProfileSessionUI(loadBuyerProfile()); } catch (_) {}
    const profileFeedback = document.getElementById('profileLoginFeedback');
    if (profileFeedback) { profileFeedback.textContent = 'Faça login para continuar sua compra.'; profileFeedback.className = 'form-feedback error'; }
    setTimeout(() => document.getElementById('profileLoginRa')?.focus(), 120);
    return;
  }
  // Preenche automático com dados do perfil
  if (!buyer && profile.nomeCompleto) { buyer = profile.nomeCompleto; if (buyerInput) buyerInput.value = buyer; }
  if (!contact && (profile.whatsapp || profile.email)) { contact = profile.whatsapp || profile.email; if (contactInput) contactInput.value = contact; }

  if (cfg.requireName && !buyer) { if (feedback) { feedback.textContent = 'Informe seu nome para continuar.'; feedback.classList.add('error'); } buyerInput?.focus(); return; }
  if (cfg.askContact && cfg.requireContact && !contact) { if (feedback) { feedback.textContent = 'Informe seu contato para continuar.'; feedback.classList.add('error'); } contactInput?.focus(); return; }

  const pricing = getCartPricing();
  if (pricing.couponCode && !pricing.coupon) {
    const cfb = document.getElementById('couponFeedback');
    if (cfb) { cfb.textContent = pricing.couponError || 'Cupom inválido.'; cfb.className = 'form-feedback error'; }
    if (feedback) { feedback.textContent = 'Revise o cupom antes de finalizar.'; feedback.classList.add('error'); }
    return;
  }

  const order = {
    id: makeOrderId(),
    buyer: buyer || 'Cliente',
    contact: cfg.askContact ? contact : '',
    createdAt: new Date(),
    items: items.map(i => ({ id: i.id, name: i.name, category: i.category || i.tag || 'Servico', price: i.unitPrice, quantity: i.quantity, subtotal: i.subtotal })),
    totalQty: cartTotalQty(),
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    couponCode: pricing.coupon ? pricing.coupon.code : '',
    totalValue: pricing.total
  };

  // save local history
  try {
    const raw = localStorage.getItem(CATALOG_ORDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? list : [];
    next.unshift({ ...order, createdAt: order.createdAt.toISOString() });
    localStorage.setItem(CATALOG_ORDERS_KEY, JSON.stringify(next.slice(0, 30)));
  } catch {}

  // create a single grouped order record for admin (one group per checkout)
  (async () => {
    try {
      const profile = loadBuyerProfile();
      const logged = isProfileSessionActive(profile);
      const buyerRa = logged ? String(profile.ra || '').trim() : '';
      const buyerDigit = logged ? String(profile.digito || '').trim() : '';
      const itemsSummary = order.items.map(i => `${i.quantity}x ${i.name}`).join(', ');
      await createOrder({
        id: uid(),
        createdAt: order.createdAt.toISOString(),
        status: 'pendente',
        type: 'catalog_cart',
        serviceName: `Pedido (${order.totalQty} ${order.totalQty === 1 ? 'item' : 'itens'})`,
        itemName: itemsSummary,
        customerName: order.buyer,
        customerPhone: order.contact,
        customerEmail: '',
        notes: `Pedido ${order.id} | Cliente: ${order.buyer}${buyerRa ? ` | RA: ${buyerRa}-${buyerDigit}` : ''}${order.contact ? ` | Contato: ${order.contact}` : ''} | Itens: ${itemsSummary} | Cupom: ${order.couponCode || '-'} | Desconto: ${fmtBRL(order.discount)} | Total: ${fmtBRL(order.totalValue)}`,
        details: {
          orderId: order.id,
          buyer: order.buyer,
          contact: order.contact,
          buyerRa,
          buyerDigit,
          items: order.items,
          totalQty: order.totalQty,
          subtotal: order.subtotal,
          discount: order.discount,
          couponCode: order.couponCode,
          totalValue: order.totalValue,
          source: 'catalog-cart'
        }
      });
    } catch (e) { console.warn('Falha ao registrar pedido do catalogo no admin', e); }
  })();

  showSuccessModal(order);
  clearCart();
  catalogState.couponCode = '';
  if (buyerInput) buyerInput.value = '';
  if (contactInput) contactInput.value = '';
  const couponInput = document.getElementById('couponCodeInput'); if (couponInput) couponInput.value = '';
  const couponFb = document.getElementById('couponFeedback'); if (couponFb) { couponFb.textContent=''; couponFb.className='form-feedback'; }
  closeCart();
  try { updateProfileSessionUI(loadBuyerProfile()); } catch (_) {}
}
function makeOrderId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PED-${stamp}-${rand}`;
}

function showSuccessModal(order) {
  const overlay = document.getElementById('successOverlay');
  const summary = document.getElementById('orderSummary');
  if (!overlay || !summary) return;
  const dateStr = order.createdAt.toLocaleString('pt-BR');
  const itemsHtml = order.items.map(item => `
    <div class="summary-item">
      <div class="summary-item-left">
        <span class="summary-item-name">${escapeHtml(item.name)}</span>
        <span class="summary-item-meta">${item.quantity}x ${fmtBRL(item.price)}</span>
      </div>
      <strong class="summary-item-sub">${fmtBRL(item.subtotal)}</strong>
    </div>`).join('');
  summary.innerHTML = `
    <div class="summary-top">
      <div class="summary-row"><span>Pedido</span><strong>${escapeHtml(order.id)}</strong></div>
            ${order.buyer && order.buyer !== 'Cliente' ? `<div class="summary-row"><span>Nome</span><strong>${escapeHtml(order.buyer)}</strong></div>` : ''}
      ${order.contact ? `<div class="summary-row"><span>Contato</span><strong>${escapeHtml(order.contact)}</strong></div>` : ''}
      <div class="summary-row"><span>Data</span><strong>${escapeHtml(dateStr)}</strong></div>
    </div>
    <div class="summary-divider"></div>
    <div class="summary-items">${itemsHtml}</div>
    <div class="summary-divider"></div>
    <div class="summary-row"><span>Total de itens</span><strong>${order.totalQty}</strong></div>
    <div class="summary-row"><span>Subtotal</span><strong>${fmtBRL(Number(order.subtotal ?? order.totalValue ?? 0))}</strong></div>
    ${(Number(order.discount || 0) > 0) ? `<div class="summary-row"><span>Desconto${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</span><strong>- ${fmtBRL(Number(order.discount || 0))}</strong></div>` : ''}
    <div class="summary-row summary-row-total"><span>Total</span><strong>${fmtBRL(order.totalValue)}</strong></div>`;
  overlay.classList.add('show');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  document.getElementById('successClose')?.focus?.({ preventScroll: true });
}
function closeSuccessModal() {
  const overlay = document.getElementById('successOverlay');
  if (!overlay) return;
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden', 'true');
  releaseBodyLock();
}

function bindCatalogEvents() {
  const search = document.getElementById('serviceSearch');
  if (search) search.addEventListener('input', (e) => { catalogState.search = e.target.value || ''; renderServices(); });
  document.getElementById('cartTrigger')?.addEventListener('click', openCart);
  document.getElementById('openCartFromRequest')?.addEventListener('click', openCart);
  document.getElementById('cartClose')?.addEventListener('click', closeCart);
  document.getElementById('cartOverlay')?.addEventListener('click', (e) => { if (e.target && e.target.id === 'cartOverlay') closeCart(); });
  document.getElementById('infoClose')?.addEventListener('click', closeInfoModal);
  document.getElementById('infoClose2')?.addEventListener('click', closeInfoModal);
  document.getElementById('infoOverlay')?.addEventListener('click', (e) => { if (e.target && e.target.id === 'infoOverlay') closeInfoModal(); });
  document.getElementById('successClose')?.addEventListener('click', closeSuccessModal);
  document.getElementById('successOverlay')?.addEventListener('click', (e) => { if (e.target && e.target.id === 'successOverlay') closeSuccessModal(); });
  document.getElementById('checkoutBtn')?.addEventListener('click', handleCheckout);
  document.getElementById('buyerId')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleCheckout(); } });
  document.getElementById('buyerContact')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleCheckout(); } });
  document.getElementById('applyCouponBtn')?.addEventListener('click', applyCouponFromInput);
  document.getElementById('removeCouponBtn')?.addEventListener('click', removeCoupon);
  document.getElementById('couponCodeInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCouponFromInput(); } });
  document.getElementById('buyerId')?.addEventListener('input', () => {
    const fb = document.getElementById('checkoutFeedback');
    if (fb && fb.classList.contains('error')) { fb.textContent = ''; fb.className = 'form-feedback'; }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.getElementById('successOverlay')?.classList.contains('show')) { closeSuccessModal(); return; }
    if (document.getElementById('infoOverlay')?.classList.contains('show')) { closeInfoModal(); return; }
    if (document.getElementById('cartOverlay')?.classList.contains('show')) { closeCart(); return; }
  });
}

function initCatalogUI() {
  renderCategoryFilters();
  bindCatalogEvents();
  syncCatalogUI();
}

// Request form fields (kept for solicitacao tab)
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
  let navBackdrop = document.getElementById('navBackdrop');
  if (!navBackdrop) {
    navBackdrop = document.createElement('div');
    navBackdrop.id = 'navBackdrop';
    navBackdrop.className = 'nav-backdrop';
    document.body.appendChild(navBackdrop);
  }
  const syncBackdrop = () => {
    const open = !!(mainNav && mainNav.classList.contains('open'));
    navBackdrop.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };
  const closeMenu = () => {
    if (mainNav) mainNav.classList.remove('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    syncBackdrop();
  };
  const openMenu = () => {
    if (mainNav) mainNav.classList.add('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
    syncBackdrop();
  };
  window.__closeMobileMenu = closeMenu;
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      if (mainNav.classList.contains('open')) closeMenu(); else openMenu();
    });
    navBackdrop.addEventListener('click', closeMenu);
    mainNav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    // close when tapping any nav action/button (mobile)
    mainNav.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('.nav-tab') || t.closest('#cartTrigger') || t.closest('[data-tab-link]') || t.closest('.admin-nav-link')) closeMenu();
    });
    document.addEventListener('click', (e) => {
      if (!mainNav.classList.contains('open')) return;
      const t = e.target;
      if (!(t instanceof Node)) return;
      if (mainNav.contains(t) || menuToggle.contains(t) || navBackdrop.contains(t)) return;
      closeMenu();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 800) closeMenu(); });
  }  // Panel-tab navigation (index.html variant: .nav-tab / .tab-panel)
  const getTabBtns = () => Array.from(document.querySelectorAll('.nav-tab[data-tab]'));
  const getVisibleTabBtns = () => getTabBtns().filter(b => b.style.display !== 'none' && !b.disabled);
  const getPanels = () => Array.from(document.querySelectorAll('.tab-panel'));
  function activateTab(name) {
    const visible = getVisibleTabBtns();
    if (!visible.length) return;
    const targetBtn = visible.find(b => b.getAttribute('data-tab') === name) || visible[0];
    const targetName = targetBtn ? targetBtn.getAttribute('data-tab') : name;
    getTabBtns().forEach(b => b.classList.toggle('active', b === targetBtn));
    getPanels().forEach(p => p.classList.toggle('active', p.id === 'tab-' + targetName));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeMenu();
  }
  if (getTabBtns().length && getPanels().length) {
    getTabBtns().forEach(btn => btn.addEventListener('click', (e) => {
      if (btn.style.display === 'none' || btn.disabled) return;
      e.preventDefault();
      activateTab(btn.getAttribute('data-tab'));
    }));
    document.querySelectorAll('[data-tab-link]').forEach(el => el.addEventListener('click', (e) => {
      const name = el.getAttribute('data-tab-link');
      if (!name) return;
      const targetBtn = document.querySelector('.nav-tab[data-tab="' + CSS.escape(name) + '"]');
      if (targetBtn && (targetBtn.style.display === 'none' || targetBtn.disabled)) return;
      e.preventDefault();
      activateTab(name);
    }));
    const activeBtn = getVisibleTabBtns().find(b => b.classList.contains('active')) || getVisibleTabBtns()[0];
    if (activeBtn) activateTab(activeBtn.getAttribute('data-tab'));
    window.__activateTab = activateTab;
  }
}
function initServiceFilters() {
  // catalog UI binds its own events in initCatalogUI(); keep this as no-op for compatibility.
}

function populateServiceSelect(services) {
  const sel = document.getElementById('requestService');
  if (!sel) return;
  const current = sel.value;
  const list = Array.isArray(services) ? services : [];
  const opts = ['<option value="">Selecione um servico...</option>']
    .concat(list.map(s => `<option value="${escapeHtml(String(s.name || s.id || 'Servico'))}">${escapeHtml(String(s.name || 'Servico'))}</option>`));
  sel.innerHTML = opts.join('');
  if (current) sel.value = current;
}
function applyIntroSettings(content) {
  const intro = (content && content.intro) ? content.intro : {};
  const overlay = document.getElementById("introOverlay");
  const video = document.getElementById("introVideo");
  const source = document.getElementById("introVideoSource");
  const loadingText = document.getElementById("introLoadingText");
  const text = (intro.loadingText || "Carregando experiencia...").trim();
  const videoUrl = (intro.videoUrl || "").trim();
  const enabled = intro.enabled !== false;

  if (loadingText) loadingText.textContent = text;

  if (video && source && videoUrl) {
    const current = source.getAttribute("src") || "";
    if (current !== videoUrl) {
      source.setAttribute("src", videoUrl);
      video.load();
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") playPromise.catch(() => {});
    }
  }

  if (!enabled && overlay) {
    overlay.classList.add("hidden");
    overlay.style.display = "none";
  }
  return enabled;
}

function initIntro() {
  const overlay = document.getElementById("introOverlay");
  const video = document.getElementById("introVideo");
  const bar = document.getElementById("introLoadingFill");
  if (!overlay) return;

  // apply saved intro config early (before async content load)
  try {
    const saved = (typeof window.loadSiteContent === "function") ? window.loadSiteContent() : null;
    const intro = (saved && saved.intro) ? saved.intro : {};
    if (intro.enabled === false) { overlay.classList.add("hidden"); overlay.style.display = "none"; return; }
    const source = document.getElementById("introVideoSource");
    const loadingText = document.getElementById("introLoadingText");
    if (intro.loadingText && loadingText) loadingText.textContent = intro.loadingText;
    if (intro.videoUrl && source && video) {
      const current = source.getAttribute("src") || "";
      if (current !== intro.videoUrl) { source.setAttribute("src", intro.videoUrl); video.load(); const p = video.play(); if (p && p.catch) p.catch(() => {}); }
    }
  } catch (e) { /* ignore */ }

  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    overlay.classList.add("hidden");
    setTimeout(() => { overlay.style.display = "none"; }, 450);
  };

  // animated loading bar
  if (bar) {
    bar.style.width = "0%";
    let p = 0;
    const tick = () => {
      if (hidden) return;
      p = Math.min(100, p + (p < 70 ? 7 : p < 90 ? 3 : 1.5));
      bar.style.width = p + "%";
      if (p < 100) requestAnimationFrame(() => setTimeout(tick, 110));
    };
    setTimeout(tick, 100);
  }

  // Auto hide (no skip/sound/pause buttons)
  if (video) {
    video.addEventListener("ended", hide);
    video.addEventListener("error", () => { if (bar) bar.style.width = "100%"; setTimeout(hide, 900); });
    setTimeout(() => { if (bar) bar.style.width = "100%"; }, 3200);
    setTimeout(hide, 5200);
  } else {
    setTimeout(hide, 1200);
  }
}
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
  initIntro(); initMenu();
  if (requestForm) requestForm.addEventListener('submit', handleRequestSubmit);
  await applyContent();
  _cachedServices = await loadServices();
  populateServiceSelect(_cachedServices);
  renderRequestFields((_cachedContent && _cachedContent.requestFields) || []);
  populateServiceSelect(_cachedServices); // repopulate after fields render
  initCatalogUI();
  initBuyerProfileFeature();
  initScrollSpy();
  if (adminNavLink) { const ok = await isAdmin(); adminNavLink.style.display = ok ? '' : 'none'; }
}
document.addEventListener('DOMContentLoaded', init);

/* =========================
   Perfil do comprador (mesmo site, sem senha)
   - Login por RA + Dígito
   - Salva no localStorage (e tenta sincronizar no Store/Firebase)
   - Fica "logado" neste navegador (sessão local)
   - Personalizável (campos extras definidos no admin)
   ========================= */
const PROFILE_STORAGE_KEY = "buyer_profile_v1";
const PROFILE_FIELDS_STORAGE_KEY = "buyer_profile_custom_fields_v1";
const PROFILE_SESSION_KEY = "buyer_profile_session_v1";
const PROFILE_REGISTRY_KEY = "site_demo_buyer_profiles_v1";

function sanitizeRa(value) { return String(value || "").replace(/\D/g, ""); }
function sanitizeDigit(value) { return String(value || "").replace(/\D/g, "").slice(0, 2); }

function loadBuyerProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { nomeCompleto:"", ra:"", digito:"", serie:"", photo:"", email:"", whatsapp:"", documento:"", cep:"", endereco:"", custom:{} };
    const p = JSON.parse(raw);
    return {
      nomeCompleto: p?.nomeCompleto || "",
      ra: sanitizeRa(p?.ra || ""),
      digito: sanitizeDigit(p?.digito || ""),
      serie: String(p?.serie || p?.serieId || "").trim(),
      photo: String(p?.photo || p?.avatar || "").trim(),
      email: p?.email || "",
      whatsapp: p?.whatsapp || p?.telefone || "",
      documento: p?.documento || "",
      cep: p?.cep || "",
      endereco: p?.endereco || "",
      custom: (p?.custom && typeof p.custom === "object") ? p.custom : {}
    };
  } catch { return { nomeCompleto:"", ra:"", digito:"", serie:"", photo:"", email:"", whatsapp:"", documento:"", cep:"", endereco:"", custom:{} }; }
}

function loadProfileSession() {
  try { const raw = localStorage.getItem(PROFILE_SESSION_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function saveProfileSession(profile) {
  const ra = String(profile?.ra || "").trim();
  const digito = String(profile?.digito || "").trim();
  if (!ra || !digito) return;
  localStorage.setItem(PROFILE_SESSION_KEY, JSON.stringify({ ra, digito, loggedAt: new Date().toISOString() }));
}
function clearProfileSession() { localStorage.removeItem(PROFILE_SESSION_KEY); }
function isProfileSessionActive(profile) {
  const s = loadProfileSession();
  if (!s) return false;
  const p = profile || loadBuyerProfile();
  return !!(p.ra && p.digito && String(s.ra) === String(p.ra) && String(s.digito) === String(p.digito));
}

function upsertBuyerProfileRegistry(profile) {
  try {
    const p = { ...profile };
    const ra = String(p.ra || "").trim();
    const digito = String(p.digito || "").trim();
    if (!ra || !digito) return;
    const id = `buyer_${ra}_${digito}`;
    const listRaw = localStorage.getItem(PROFILE_REGISTRY_KEY);
    const list = listRaw ? JSON.parse(listRaw) : [];
    const arr = Array.isArray(list) ? list : [];
    const idx = arr.findIndex(x => x && (x.id === id || (String(x.ra||'')===ra && String(x.digito||'')===digito)));
    const now = new Date().toISOString();
    const next = { ...(idx >= 0 ? arr[idx] : {}), ...p, id, ra, digito, updatedAt: now, createdAt: (idx >= 0 ? arr[idx].createdAt : null) || now };
    if (idx >= 0) arr[idx] = next; else arr.unshift(next);
    localStorage.setItem(PROFILE_REGISTRY_KEY, JSON.stringify(arr));
  } catch (e) { console.warn('Falha ao salvar registro local de perfis', e); }
}

async function syncBuyerProfileRemote(profile) {
  try {
    if (window.Store && typeof window.Store.saveBuyerProfile === 'function') {
      await window.Store.saveBuyerProfile(profile);
    }
  } catch (e) { console.warn('Falha ao sincronizar perfil no Store', e); }
}

function findExistingBuyerProfileByRaDigit(ra, digito, exceptId = "") {
  const id = `buyer_${sanitizeRa(ra)}_${sanitizeDigit(digito)}`;
  try {
    const raw = localStorage.getItem(PROFILE_REGISTRY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const arr = Array.isArray(list) ? list : [];
    return arr.find(x => String(x?.id || "") === id && String(x?.id || "") !== String(exceptId || "")) || null;
  } catch { return null; }
}

function saveBuyerProfile(profile, opts = {}) {
  const normalized = {
    ...profile,
    ra: sanitizeRa(profile?.ra),
    digito: sanitizeDigit(profile?.digito),
    nomeCompleto: String(profile?.nomeCompleto || "").trim(),
    serie: String(profile?.serie || "").trim(),
    photo: String(profile?.photo || "").trim()
  };
  if (!normalized.ra || !normalized.digito) {
    throw new Error("RA e dígito são obrigatórios.");
  }
  const id = `buyer_${normalized.ra}_${normalized.digito}`;
  const existing = findExistingBuyerProfileByRaDigit(normalized.ra, normalized.digito, id);
  // Se já existe outro registro com mesmo RA+dígito (conta diferente), bloqueia
  if (existing && String(existing.id || "") !== id) {
    throw new Error("Já existe uma conta com esse RA e dígito.");
  }
  // Também bloqueia se o usuário atual está tentando mudar RA/dígito para uma conta já existente
  const current = loadBuyerProfile();
  const currentId = (current?.ra && current?.digito) ? `buyer_${sanitizeRa(current.ra)}_${sanitizeDigit(current.digito)}` : "";
  if (currentId && currentId !== id) {
    const conflict = findExistingBuyerProfileByRaDigit(normalized.ra, normalized.digito, "");
    if (conflict) throw new Error("Já existe uma conta com esse RA e dígito.");
  }

  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalized));
  upsertBuyerProfileRegistry(normalized);
  if (opts.keepSession !== false) {
    const s = loadProfileSession();
    if (s && sanitizeRa(s.ra) === normalized.ra && sanitizeDigit(s.digito) === normalized.digito) {
      saveProfileSession(normalized);
    } else {
      // se mudou RA/dígito da própria conta, atualiza sessão para a nova identidade
      saveProfileSession(normalized);
    }
  }
  syncBuyerProfileRemote(normalized);
}
function normalizeProfileCustomFields(arr) {
  return (Array.isArray(arr) ? arr : [])
    .map((f, idx) => ({
      id: String(f?.id || ('pcf_' + (idx + 1))),
      label: String(f?.label || '').trim(),
      placeholder: String(f?.placeholder || ''),
      required: !!f?.required,
      type: (['text','email','tel','number','textarea'].includes(String(f?.type || 'text')) ? String(f.type) : 'text')
    }))
    .filter(f => f.label);
}

function getProfileCustomFieldsFromContent() {
  const c = (typeof _cachedContent !== "undefined" && _cachedContent) ? _cachedContent : {};
  const p = c.profilePage || {};
  return normalizeProfileCustomFields(p.customFields || []);
}

function loadProfileCustomFields() {
  // Admin-configured fields (preferred). Fallback to local legacy list for compatibility.
  const fromContent = getProfileCustomFieldsFromContent();
  if (fromContent.length) return fromContent;
  try {
    const raw = localStorage.getItem(PROFILE_FIELDS_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return normalizeProfileCustomFields(arr);
  } catch { return []; }
}
function saveProfileCustomFields(fields) { localStorage.setItem(PROFILE_FIELDS_STORAGE_KEY, JSON.stringify(normalizeProfileCustomFields(fields))); }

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
    // if still too big, try lower quality
    let q = quality;
    while (out.length * 0.75 > maxBytes && q > 0.5) {
      q -= 0.08;
      out = canvas.toDataURL(mime, q);
    }
    return out;
  } catch {
    return src;
  }
}

function profileInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
}
function profileIsComplete(p) {
  const cfg = getProfilePageConfig();
  const f = cfg.fields || {};
  const ok = (key, val) => (f[key]?.visible === false || !f[key]?.required) ? true : !!String(val || "").trim();
  return ok("name", p?.nomeCompleto) && ok("ra", p?.ra) && ok("digit", p?.digito) && ok("serie", p?.serie) &&
         ok("email", p?.email) && ok("whatsapp", p?.whatsapp) && ok("document", p?.documento) && ok("cep", p?.cep) && ok("address", p?.endereco);
}

function getProfileFromForm() {
  const customFields = loadProfileCustomFields();
  const custom = {};
  customFields.forEach(f => {
    const el = document.getElementById(`profileCustom_${f.id}`);
    custom[f.id] = el ? el.value : (loadBuyerProfile().custom?.[f.id] || "");
  });
  const prev = loadBuyerProfile();
  return {
    nomeCompleto: document.getElementById("profileName")?.value.trim() || "",
    ra: sanitizeRa(document.getElementById("profileRa")?.value.trim() || ""),
    digito: sanitizeDigit(document.getElementById("profileDigit")?.value.trim() || ""),
    serie: String(document.getElementById("profileSerie")?.value || prev.serie || "").trim(),
    photo: prev.photo || "",
    email: document.getElementById("profileEmail")?.value.trim() || "",
    whatsapp: document.getElementById("profilePhone")?.value.trim() || "",
    documento: document.getElementById("profileDocument")?.value.trim() || "",
    cep: document.getElementById("profileCep")?.value.trim() || "",
    endereco: document.getElementById("profileAddress")?.value.trim() || "",
    custom
  };
}

function getProfileSeriesOptions() {
  return normalizeSeriesOptions(getProfilePageConfig().seriesOptions || []);
}
function getSeriesLabelById(id) {
  const v = String(id || "").trim();
  if (!v) return "";
  const found = getProfileSeriesOptions().find(o => o.id === v || o.label === v);
  return found ? found.label : v;
}
function renderProfileSeriesSelects(selectedValue) {
  const cfg = getProfilePageConfig();
  const options = getProfileSeriesOptions();
  const current = String(selectedValue ?? loadBuyerProfile().serie ?? "").trim();
  const build = (placeholder) => {
    const ph = placeholder || cfg.fields?.serie?.placeholder || "Selecione sua série";
    const opts = [`<option value="">${escapeHtml(ph)}</option>`];
    options.forEach(o => {
      const sel = (o.id === current || o.label === current) ? " selected" : "";
      opts.push(`<option value="${escapeHtml(o.id)}"${sel}>${escapeHtml(o.label)}</option>`);
    });
    if (current && !options.some(o => o.id === current || o.label === current)) {
      opts.push(`<option value="${escapeHtml(current)}" selected>${escapeHtml(current)} (atual)</option>`);
    }
    return opts.join("");
  };
  const loginSel = document.getElementById("profileLoginSerie");
  if (loginSel) loginSel.innerHTML = build(cfg.fields?.serie?.placeholder || "Selecione sua série");
  const editSel = document.getElementById("profileSerie");
  if (editSel) editSel.innerHTML = build(cfg.fields?.serie?.placeholder || "Selecione sua série");
}

function fillProfileForm(profile) {
  const p = profile || loadBuyerProfile();
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ""; };
  set("profileName", p.nomeCompleto);
  set("profileRa", p.ra);
  set("profileDigit", p.digito);
  set("profileEmail", p.email);
  set("profilePhone", p.whatsapp);
  set("profileDocument", p.documento);
  set("profileCep", p.cep);
  set("profileAddress", p.endereco);
  renderProfileSeriesSelects(p.serie);
  renderProfileCustomFields(p);
  renderProfileSummary(p);
}

function renderProfileCustomFields(profile) {
  const wrap = document.getElementById("profileCustomFields");
  if (!wrap) return;
  const fields = loadProfileCustomFields();
  const p = profile || loadBuyerProfile();
  if (!fields.length) {
    wrap.innerHTML = `<div class="profile-custom-empty">Nenhum campo extra configurado.</div>`;
    return;
  }
  wrap.innerHTML = fields.map(f => {
    const value = escapeHtml((p.custom && p.custom[f.id]) || "");
    const label = escapeHtml(f.label || "Campo");
    const ph = escapeHtml(f.placeholder || "");
    const req = f.required ? '<span class="req">*</span>' : '<span class="muted-inline">(opcional)</span>';
    const type = ['email','tel','number','text'].includes(String(f.type || 'text')) ? f.type : 'text';
    if (f.type === 'textarea') {
      return `
      <div class="profile-custom-field-row profile-custom-field-row-public">
        <label class="field" style="grid-column:1/-1;">
          <span>${label} ${req}</span>
          <textarea id="profileCustom_${escapeHtml(f.id)}" data-custom-value="${escapeHtml(f.id)}" rows="3" placeholder="${ph}">${value}</textarea>
        </label>
      </div>`;
    }
    return `
    <div class="profile-custom-field-row profile-custom-field-row-public">
      <label class="field" style="grid-column:1/-1;">
        <span>${label} ${req}</span>
        <input type="${type}" id="profileCustom_${escapeHtml(f.id)}" data-custom-value="${escapeHtml(f.id)}" value="${value}" placeholder="${ph}">
      </label>
    </div>`;
  }).join("");

  wrap.querySelectorAll("[data-custom-value]").forEach(inp => inp.addEventListener("input", () => {
    const pNow = getProfileFromForm();
    saveBuyerProfile(pNow);
    renderProfileSummary(pNow);
  }));
}

function renderProfileSummary(profile) {
  const p = profile || loadBuyerProfile();
  const nameEl = document.getElementById("profileSummaryName");
  const statusEl = document.getElementById("profileSummaryStatus");
  const avatarEl = document.getElementById("profileAvatar");
  const listEl = document.getElementById("profileSummaryList");
    const cfg = getProfilePageConfig();
  if (nameEl) nameEl.textContent = p.nomeCompleto?.trim() || (cfg.summaryTitleFallback || "Seu perfil");
  if (avatarEl) avatarEl.textContent = profileInitials(p.nomeCompleto);
  if (statusEl) statusEl.textContent = profileIsComplete(p) ? (cfg.summaryReadyText || "Perfil pronto para usar no checkout.") : (cfg.summaryEmptyText || "Preencha seus dados para agilizar a compra.");

    const rows = [];
  const push = (label, value) => rows.push(`<div class="profile-summary-item"><span class="profile-summary-label">${escapeHtml(label)}</span><span class="profile-summary-value ${value ? "" : "profile-summary-empty"}">${escapeHtml(value || "Não preenchido")}</span></div>`);
  if (cfg.fields?.name?.visible !== false) push(cfg.fields?.name?.label || "Nome", p.nomeCompleto);
  if (cfg.fields?.ra?.visible !== false || cfg.fields?.digit?.visible !== false) {
    push(`${cfg.fields?.ra?.label || "RA"} / ${cfg.fields?.digit?.label || "Dígito"}`, (p.ra || p.digito) ? `${p.ra || "—"}-${p.digito || "—"}` : "");
  }
    if (cfg.fields?.serie?.visible !== false) push(cfg.fields?.serie?.label || "Série", getSeriesLabelById(p.serie));
  const customFields = loadProfileCustomFields();
  if (cfg.showCustomFields !== false) customFields.forEach(f => push(f.label || "Campo", p.custom?.[f.id] || ""));
  if (listEl) listEl.innerHTML = rows.join("");
}

function setProfileMode(mode) {
  const loginForm = document.getElementById("profileLoginForm");
  const registerForm = document.getElementById("profileForm");
  const loginTab = document.getElementById("profileModeLogin");
  const regTab = document.getElementById("profileModeRegister");
  const isLogin = mode === "login";
  if (loginForm) loginForm.style.display = isLogin ? "" : "none";
  if (registerForm) registerForm.style.display = isLogin ? "none" : "";
  loginTab?.classList.toggle("active", isLogin);
  regTab?.classList.toggle("active", !isLogin);
}

function fmtDate(value) {
  try {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleString("pt-BR");
  } catch { return "-"; }
}

function normalizeOrderStatus(raw) {
  const s = String(raw || "pendente").toLowerCase().trim().replace(/\s+/g, "_");
  if (["finalizado","concluido","concluida","concluído","concluída","entregue","done","completed"].includes(s)) return "finalizado";
  if (["em_andamento","andamento","em_progresso","processando","preparando"].includes(s)) return "em_andamento";
  if (["aceito","aceita","aprovado","aprovada","confirmado","confirmada"].includes(s)) return "aceito";
  if (["recusado","recusada","cancelado","cancelada","rejeitado","rejeitada"].includes(s)) return "recusado";
  return "pendente";
}
function orderStatusLabel(status) {
  const map = { pendente: "Pendente", em_andamento: "Em andamento", aceito: "Aceito", recusado: "Recusado", finalizado: "Finalizado" };
  return map[normalizeOrderStatus(status)] || "Pendente";
}
function orderStatusClass(status) {
  const s = normalizeOrderStatus(status);
  if (s === "finalizado" || s === "aceito") return "is-ok";
  if (s === "em_andamento") return "is-info";
  if (s === "recusado") return "is-danger";
  return "is-warn";
}
async function getProfileOrders(profile) {
  const p = profile || loadBuyerProfile();
  const ra = String(p.ra || "").trim();
  const dig = String(p.digito || "").trim();
  const name = String(p.nomeCompleto || "").trim().toLowerCase();
  const contact = String(p.whatsapp || p.email || "").trim().toLowerCase();
  const orders = [];
  try {
    const adminOrders = await loadOrders();
    if (Array.isArray(adminOrders)) adminOrders.forEach(o => {
      const details = o?.details || {};
      const oRa = String(details.ra || details.buyerRa || "").trim();
      const oDig = String(details.digito || details.buyerDigit || "").trim();
      const oName = String(o.customerName || details.buyer || "").trim().toLowerCase();
      const oContact = String(o.customerPhone || o.customerEmail || details.contact || "").trim().toLowerCase();
      const matchRa = !!(ra && dig && oRa && oDig && ra === oRa && dig === oDig);
      const matchNameContact = !!(name && oName && name === oName && (!contact || !oContact || contact === oContact));
      if (matchRa || matchNameContact) {
        orders.push({
          id: o.id || details.orderId || uid(),
          createdAt: o.createdAt || new Date().toISOString(),
          status: o.status || "pendente",
          title: o.itemName || o.serviceName || "Pedido",
          subtitle: o.notes || o.customerName || "",
          total: details.totalValue
        });
      }
    });
  } catch (_) {}

  // Sem fallback de histórico local: pedidos exibidos vêm da fonte admin/Store para refletir edição/exclusão.

  return orders.sort((a,b)=> String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
}

async function renderProfileAccountView(profile) {
  const p = profile || loadBuyerProfile();
  const logged = isProfileSessionActive(p);
  const accountView = document.getElementById("profileAccountView");
  const authWrap = document.getElementById("profileAuthEditWrap");
  const summaryCard = document.querySelector(".profile-summary-card");
  if (accountView) accountView.style.display = logged ? "" : "none";
  if (authWrap) authWrap.style.display = logged ? "none" : "";
  if (summaryCard) summaryCard.style.display = logged ? "none" : (getProfilePageConfig().showSummary === false ? "none" : "");

  const sessionStatus = document.getElementById("profileSessionStatus");
  const logoutBtn = document.getElementById("profileLogoutBtn");
  if (sessionStatus) {
    sessionStatus.textContent = logged ? "" : "Entre com seu RA e dígito para ver seu perfil.";
    sessionStatus.className = "form-feedback profile-session-status " + (logged ? "success" : "");
  }
  if (logoutBtn) logoutBtn.style.display = "none";
  if (!logged) return;

  const avatar = document.getElementById("profileAccountAvatar");
  const name = document.getElementById("profileAccountName");
  const meta = document.getElementById("profileAccountMeta");
  const badges = document.getElementById("profileAccountBadges");
  const details = document.getElementById("profileAccountDetails");
  const ordersWrap = document.getElementById("profileOrdersList");

  if (avatar) {
    if (p.photo) avatar.innerHTML = `<img src="${escapeHtml(p.photo)}" alt="Foto de perfil">`;
    else avatar.textContent = profileInitials(p.nomeCompleto);
  }
  if (name) name.textContent = p.nomeCompleto?.trim() || "Meu perfil";
  if (meta) meta.textContent = `RA ${p.ra || "-"}${p.digito ? "-" + p.digito : ""}`;
  const serieEl = document.getElementById("profileAccountSerie");
  if (serieEl) {
    const serieLabel = getSeriesLabelById(p.serie);
    serieEl.textContent = serieLabel ? `Série: ${serieLabel}` : "Série: -";
    serieEl.style.display = (getProfilePageConfig().fields?.serie?.visible === false) ? "none" : "";
  }

  const cfg = getProfilePageConfig();
  const rows = [];
  const push = (label, value) => rows.push(`<div class="profile-summary-item"><span class="profile-summary-label">${escapeHtml(label)}</span><span class="profile-summary-value ${value ? "" : "profile-summary-empty"}">${escapeHtml(value || "Não preenchido")}</span></div>`);
  if (cfg.fields?.name?.visible !== false) push(cfg.fields?.name?.label || "Nome", p.nomeCompleto);
  if (cfg.fields?.ra?.visible !== false || cfg.fields?.digit?.visible !== false) push(`${cfg.fields?.ra?.label || "RA"} / ${cfg.fields?.digit?.label || "Dígito"}`, (p.ra || p.digito) ? `${p.ra || "-"}-${p.digito || "-"}` : "");
  if (cfg.fields?.serie?.visible !== false) push(cfg.fields?.serie?.label || "Série", getSeriesLabelById(p.serie));
  const customFields = loadProfileCustomFields();
  if (cfg.showCustomFields !== false) customFields.forEach(f => push(f.label || "Campo", p.custom?.[f.id] || ""));
  if (details) details.innerHTML = rows.join("");

  if (ordersWrap) {
    ordersWrap.innerHTML = '<div class="profile-custom-empty">Carregando pedidos...</div>';
  }

  const orders = await getProfileOrders(p);
  const latest = orders[0];
  const statusText = latest ? orderStatusLabel(latest.status) : "Sem pedidos";
  const badgeClass = latest ? orderStatusClass(latest.status) : "info";
  if (badges) {
    badges.innerHTML = `
      <span class="profile-badge ${badgeClass}">${escapeHtml(statusText)}</span>
      <span class="profile-badge">${orders.length} ${orders.length === 1 ? "pedido" : "pedidos"}</span>
    `;
  }

  if (ordersWrap) {
    if (!orders.length) {
      ordersWrap.innerHTML = '<div class="profile-custom-empty">Nenhum pedido encontrado para este perfil ainda.</div>';
    } else {
      ordersWrap.innerHTML = orders.slice(0, 10).map(o => {
        const st = normalizeOrderStatus(o.status);
        const label = orderStatusLabel(st);
        const cls = orderStatusClass(st);
        const date = fmtDate(o.createdAt);
        const total = (o.total != null && o.total !== "") ? ` • ${fmtBRL(o.total)}` : "";
        return `
          <div class="profile-order-card">
            <div class="profile-order-top">
              <div>
                <div class="profile-order-title">${escapeHtml(o.title || "Pedido")}</div>
                <div class="profile-order-meta">${escapeHtml(date)}${escapeHtml(total)}</div>
              </div>
              <span class="profile-order-status ${cls}">${escapeHtml(label)}</span>
            </div>
          </div>`;
      }).join("");
    }
  }
}
function updateProfileSessionUI(profile) {
  const p = profile || loadBuyerProfile();
  Promise.resolve(renderProfileAccountView(p)).catch(err => console.error("Erro ao atualizar perfil", err));
}
function handleProfileSave(e) {
  e.preventDefault();
  const p = getProfileFromForm();
  const fb = document.getElementById("profileFeedback");
  const cfg = getProfilePageConfig();
  const req = (name, ok) => ok ? null : name;
  const isOn = (key) => cfg.fields?.[key]?.visible !== false;
  const missing = [
    req(cfg.fields?.name?.label || "Nome completo", !isOn("name") || !cfg.fields?.name?.required || !!p.nomeCompleto),
    req(cfg.fields?.ra?.label || "RA", !isOn("ra") || !cfg.fields?.ra?.required || !!p.ra),
    req(cfg.fields?.digit?.label || "Dígito", !isOn("digit") || !cfg.fields?.digit?.required || !!p.digito),
    req(cfg.fields?.email?.label || "E-mail", !isOn("email") || !cfg.fields?.email?.required || !!p.email),
    req(cfg.fields?.whatsapp?.label || "WhatsApp / Telefone", !isOn("whatsapp") || !cfg.fields?.whatsapp?.required || !!p.whatsapp),
    req(cfg.fields?.document?.label || "CPF / Documento", !isOn("document") || !cfg.fields?.document?.required || !!p.documento),
    req(cfg.fields?.cep?.label || "CEP", !isOn("cep") || !cfg.fields?.cep?.required || !!p.cep),
    req(cfg.fields?.address?.label || "Endereço de entrega", !isOn("address") || !cfg.fields?.address?.required || !!p.endereco),
  ].filter(Boolean);
  // Custom fields required validation (admin-configured)
  const customDefs = loadProfileCustomFields();
  customDefs.forEach(def => {
    if (def.required) {
      const val = (p.custom && p.custom[def.id]) ? String(p.custom[def.id]).trim() : "";
      if (!val) missing.push(def.label || "Campo personalizado");
    }
  });
  if (missing.length) {
    if (fb) { fb.textContent = `Preencha: ${missing.join(", ")}.`; fb.className = "form-feedback error"; }
    return;
  }
  try {
    saveBuyerProfile(p);
    saveProfileSession(p); // mantém logado após criar/salvar perfil
    renderProfileSummary(p);
    if (fb) { fb.textContent = "Perfil salvo."; fb.className = "form-feedback success"; }
    syncCheckoutProfileHint();
    updateProfileSessionUI(p);
    // se estiver logado, volta para a visão da conta
    if (isProfileSessionActive(p)) {
      const wrap = document.getElementById("profileAuthEditWrap");
      const cancel = document.getElementById("profileCancelEditBtn");
      if (wrap) wrap.style.display = "none";
      if (cancel) cancel.style.display = "none";
    }
  } catch (err) {
    console.error(err);
    if (fb) { fb.textContent = err?.message || "Não foi possível salvar o perfil."; fb.className = "form-feedback error"; }
  }
}

async function handleProfileLogin(e) {
  e.preventDefault();
  const cfg = getProfilePageConfig();
  const nameInput = String(document.getElementById("profileLoginName")?.value.trim() || "");
  const ra = sanitizeRa(document.getElementById("profileLoginRa")?.value.trim() || "");
  const dig = sanitizeDigit(document.getElementById("profileLoginDigit")?.value.trim() || "");
  const serieInput = String(document.getElementById("profileLoginSerie")?.value || "").trim();
  const fb = document.getElementById("profileLoginFeedback");
  const saved = loadBuyerProfile();

  const nameVisible = cfg.fields?.name?.visible !== false;
  const nameRequired = nameVisible && !!cfg.fields?.name?.required;
  const raVisible = cfg.fields?.ra?.visible !== false;
  const raRequired = raVisible && !!cfg.fields?.ra?.required;
  const digitVisible = cfg.fields?.digit?.visible !== false;
  const digitRequired = digitVisible && !!cfg.fields?.digit?.required;
  const serieVisible = cfg.fields?.serie?.visible !== false;
  const serieRequired = serieVisible && !!cfg.fields?.serie?.required;

  const missing = [];
  if (nameRequired && !nameInput) missing.push(cfg.fields?.name?.label || "Nome");
  if (raRequired && !ra) missing.push(cfg.fields?.ra?.label || "RA");
  if (digitRequired && !dig) missing.push(cfg.fields?.digit?.label || "Dígito");
  if (serieRequired && !serieInput) missing.push(cfg.fields?.serie?.label || "Série");
  if (missing.length) {
    if (fb) { fb.textContent = `Preencha: ${missing.join(", ")}.`; fb.className = "form-feedback error"; }
    return;
  }
  if (!ra || !dig) {
    if (fb) { fb.textContent = "RA e dígito são necessários para identificar a conta."; fb.className = "form-feedback error"; }
    return;
  }

  let profile = null;

  // 1 perfil local atual
  if (saved.ra && saved.digito && String(saved.ra) === String(ra) && String(saved.digito) === String(dig)) {
    profile = { ...saved };
  }

  // 2 registro local (outros perfis neste navegador)
  if (!profile) {
    try {
      const raw = localStorage.getItem(PROFILE_REGISTRY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const foundLocal = arr.find(p => sanitizeRa(p?.ra) === ra && sanitizeDigit(p?.digito) === dig);
      if (foundLocal) profile = { ...loadBuyerProfile(), ...foundLocal, custom: (foundLocal.custom && typeof foundLocal.custom === 'object') ? foundLocal.custom : {} };
    } catch (_) {}
  }

  // 3 remoto Store/Firebase se disponivel
  if (!profile) {
    try {
      if (window.Store && typeof window.Store.getBuyerProfileByRaDigit === 'function') {
        const foundRemote = await window.Store.getBuyerProfileByRaDigit(ra, dig);
        if (foundRemote) profile = { ...loadBuyerProfile(), ...foundRemote, custom: (foundRemote.custom && typeof foundRemote.custom === 'object') ? foundRemote.custom : {} };
      }
    } catch (e) { console.warn('Falha ao buscar perfil remoto', e); }
  }

  // 4 não existe: cria/entra automaticamente
  if (!profile) {
    profile = {
      ...loadBuyerProfile(),
      nomeCompleto: nameInput || `Aluno RA ${ra}`,
      ra,
      digito: dig,
      serie: serieInput || "",
      custom: (loadBuyerProfile().custom && typeof loadBuyerProfile().custom === 'object') ? loadBuyerProfile().custom : {}
    };
  } else {
    if (nameInput && !String(profile.nomeCompleto || '').trim()) profile.nomeCompleto = nameInput;
    if (serieInput) profile.serie = serieInput;
    profile.ra = ra;
    profile.digito = dig;
  }

  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  upsertBuyerProfileRegistry(profile);
  saveProfileSession(profile);
  fillProfileForm(profile);
  if (fb) { fb.textContent = ""; fb.className = "form-feedback"; }
  const pfb = document.getElementById("profileFeedback");
  if (pfb) { pfb.textContent = ""; pfb.className = "form-feedback"; }
  syncCheckoutProfileHint();
  updateProfileSessionUI(profile);
}
function addProfileCustomField() {
  const label = prompt("Nome do novo campo (ex.: Turma, Curso, Observação):");
  if (!label || !label.trim()) return;
  const fields = loadProfileCustomFields();
  fields.push({ id: uid(), label: label.trim() });
  saveProfileCustomFields(fields);
  renderProfileCustomFields(getProfileFromForm());
  renderProfileSummary(getProfileFromForm());
}

function clearBuyerProfile() {
  if (!confirm("Limpar os dados do perfil salvos neste navegador?")) return;
  localStorage.removeItem(PROFILE_STORAGE_KEY);
  clearProfileSession();
  fillProfileForm(loadBuyerProfile());
  const fb = document.getElementById("profileFeedback");
  if (fb) { fb.textContent = "Dados do perfil limpos."; fb.className = "form-feedback success"; }
  syncCheckoutProfileHint();
  updateProfileSessionUI(loadBuyerProfile());
}

function applyProfileToCheckout() {
  const p = loadBuyerProfile();
  const buyerInput = document.getElementById("buyerId");
  const contactInput = document.getElementById("buyerContact");
  if (buyerInput && p.nomeCompleto) buyerInput.value = p.nomeCompleto;
  if (contactInput) {
    const contact = p.whatsapp || p.email || "";
    if (contact) contactInput.value = contact;
  }
  syncCheckoutProfileHint();
  const fb = document.getElementById("checkoutFeedback");
  if (fb) {
    if (profileIsComplete(p)) { fb.textContent = "Dados do perfil aplicados ao pedido."; fb.className = "form-feedback success"; }
    else { fb.textContent = "Complete seu perfil na aba Meu perfil para preencher automaticamente."; fb.className = "form-feedback error"; }
  }
}

function syncCheckoutProfileHint() {
  const p = loadBuyerProfile();
  const hint = document.getElementById("checkoutProfileHintText");
  const btn = document.getElementById("useProfileInCheckoutBtn");
  if (hint) {
    if (profileIsComplete(p)) {
      hint.textContent = `Perfil salvo: ${p.nomeCompleto} (RA ${p.ra}-${p.digito})`;
    } else {
      hint.textContent = "Use seu perfil para preencher os dados automaticamente.";
    }
  }
  if (btn) btn.title = "Copiar dados do perfil para o checkout";
}

function normalizeSeriesOptions(list) {
  const arr = Array.isArray(list) ? list : [];
  return arr.map((item, idx) => {
    if (typeof item === "string") {
      const label = item.trim();
      if (!label) return null;
      return { id: `serie_${idx}_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`, label };
    }
    const label = String(item?.label || item?.name || item?.title || "").trim();
    if (!label) return null;
    const id = String(item?.id || `serie_${idx}_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`).trim();
    return { id, label };
  }).filter(Boolean);
}

function getProfilePageConfig() {
  const c = (typeof _cachedContent !== "undefined" && _cachedContent) ? _cachedContent : {};
  const p = c.profilePage || {};
  const d = (window.DEFAULT_SITE_CONTENT && window.DEFAULT_SITE_CONTENT.profilePage) || {};
  const fields = p.fields || {};
  const df = d.fields || {};
  const getField = (k) => ({ ...(df[k] || {}), ...(fields[k] || {}) });
  const seriesOptions = normalizeSeriesOptions(p.seriesOptions && p.seriesOptions.length ? p.seriesOptions : d.seriesOptions);
  return {
    ...d,
    ...p,
    seriesOptions,
    login: { ...(d.login || {}), ...(p.login || {}) },
    fields: {
      name: getField("name"),
      ra: getField("ra"),
      digit: getField("digit"),
      serie: getField("serie"),
      email: getField("email"),
      whatsapp: getField("whatsapp"),
      document: getField("document"),
      cep: getField("cep"),
      address: getField("address")
    }
  };
}

function applyProfilePageConfig() {
  const cfg = getProfilePageConfig();
  const setTextById = (id, value) => { const el = document.getElementById(id); if (el && value != null && value !== "") el.textContent = value; };
  const setPlaceholder = (id, value) => { const el = document.getElementById(id); if (el && value != null) el.placeholder = value; };
  const setFieldLabel = (labelId, label, required, visible = true) => {
    const el = document.getElementById(labelId);
    if (!el) return;
    const wrap = el.closest(".field");
    if (wrap) wrap.style.display = visible ? "" : "none";
    el.innerHTML = `${escapeHtml(label || "")} ${required ? '<span class="req">*</span>' : '<span class="muted-inline">(opcional)</span>'}`;
  };
  const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? "" : "none"; };

  setTextById("profilePageEyebrow", cfg.eyebrow);
  setTextById("profilePageTitle", cfg.title);
  setTextById("profilePageSubtitle", cfg.subtitle);
  setTextById("profileModeLogin", cfg.loginTabLabel || "Entrar");
  setTextById("profileModeRegister", cfg.registerTabLabel || "Editar perfil");
  setTextById("profileNoteTitle", cfg.noteTitle);
  setTextById("profileNoteText", cfg.noteText);
  setTextById("profileLoginSubmitBtn", cfg.loginButton || "Entrar");
  setTextById("profileGoRegisterBtn", cfg.loginBackButton || "Criar perfil");
  setTextById("profileSaveBtn", cfg.saveButton);
  setTextById("profileUseForCheckoutBtn", cfg.useCheckoutButton);
  setTextById("profileClearBtn", cfg.clearButton);
  setTextById("addProfileCustomFieldBtn", cfg.addCustomFieldButton);
  setTextById("profileSummaryEyebrow", cfg.summaryEyebrow);
  setTextById("profileSummaryTip", cfg.summaryTip);
  setTextById("profileIdentTitle", cfg.identificationTitle);
  setTextById("profileIdentDesc", cfg.identificationDesc);
  setTextById("profileContactTitle", cfg.contactTitle);
  setTextById("profileContactDesc", cfg.contactDesc);
  setTextById("profilePurchaseTitle", cfg.purchaseTitle);
  setTextById("profilePurchaseDesc", cfg.purchaseDesc);
  setTextById("profileCustomTitle", cfg.customTitle);
  setTextById("profileCustomDesc", cfg.customDesc);

  const f = cfg.fields || {};
  // Identification (name/ra/digit can be hidden by admin)
  show("profileFieldNameWrap", f.name?.visible !== false);
  show("profileFieldRaWrap", f.ra?.visible !== false);
    show("profileFieldDigitWrap", f.digit?.visible !== false);
  show("profileFieldSerieWrap", f.serie?.visible !== false);
  setFieldLabel("profileNameLabel", f.name?.label || "Nome completo", !!f.name?.required, f.name?.visible !== false);
  setFieldLabel("profileRaLabel", f.ra?.label || "RA", !!f.ra?.required, f.ra?.visible !== false);
  setFieldLabel("profileDigitLabel", f.digit?.label || "Dígito", !!f.digit?.required, f.digit?.visible !== false);
  setFieldLabel("profileSerieLabel", f.serie?.label || "Série", !!f.serie?.required, f.serie?.visible !== false);
  setFieldLabel("profileEmailLabel", f.email?.label || "E-mail", !!f.email?.required, f.email?.visible !== false);
  setFieldLabel("profilePhoneLabel", f.whatsapp?.label || "WhatsApp / Telefone", !!f.whatsapp?.required, f.whatsapp?.visible !== false);
  setFieldLabel("profileDocumentLabel", f.document?.label || "CPF / Documento", !!f.document?.required, f.document?.visible !== false);
  setFieldLabel("profileCepLabel", f.cep?.label || "CEP", !!f.cep?.required, f.cep?.visible !== false);
  setFieldLabel("profileAddressLabel", f.address?.label || "Endereço de entrega", !!f.address?.required, f.address?.visible !== false);

  setPlaceholder("profileName", f.name?.placeholder || "");
  setPlaceholder("profileRa", f.ra?.placeholder || "");
  setPlaceholder("profileDigit", f.digit?.placeholder || "");
  setPlaceholder("profileEmail", f.email?.placeholder || "");
  setPlaceholder("profilePhone", f.whatsapp?.placeholder || "");
  setPlaceholder("profileDocument", f.document?.placeholder || "");
  setPlaceholder("profileCep", f.cep?.placeholder || "");
  setPlaceholder("profileAddress", f.address?.placeholder || "");
      setPlaceholder("profileLoginName", f.name?.placeholder || "Seu nome");
  setPlaceholder("profileLoginRa", cfg.login?.raPlaceholder || f.ra?.placeholder || "");
  setPlaceholder("profileLoginDigit", cfg.login?.digitPlaceholder || f.digit?.placeholder || "");
  show("profileFieldLoginNameWrap", f.name?.visible !== false);
  show("profileFieldLoginRaWrap", f.ra?.visible !== false);
  show("profileFieldLoginDigitWrap", f.digit?.visible !== false);
  show("profileFieldLoginSerieWrap", f.serie?.visible !== false);
  setFieldLabel("profileLoginNameLabel", f.name?.label || "Nome", !!f.name?.required, f.name?.visible !== false);
  setFieldLabel("profileLoginRaLabel", cfg.login?.raLabel || f.ra?.label || "RA", !!f.ra?.required, f.ra?.visible !== false);
  setFieldLabel("profileLoginDigitLabel", cfg.login?.digitLabel || f.digit?.label || "Dígito", !!f.digit?.required, f.digit?.visible !== false);
  setFieldLabel("profileLoginSerieLabel", f.serie?.label || "Série", !!f.serie?.required, f.serie?.visible !== false);
  renderProfileSeriesSelects((loadBuyerProfile() || {}).serie || "");

  const identVisible = cfg.showIdentificationSection !== false && (f.name?.visible !== false || f.ra?.visible !== false || f.digit?.visible !== false);
  const contactVisible = cfg.showContactSection !== false && (f.email?.visible !== false || f.whatsapp?.visible !== false);
  const purchaseVisible = cfg.showPurchaseSection !== false && (f.document?.visible !== false || f.cep?.visible !== false || f.address?.visible !== false);
  show("profileIdentificationSection", identVisible);
  show("profileContactSection", contactVisible);
  show("profilePurchaseSection", purchaseVisible);
  show("profileCustomSection", cfg.showCustomFields !== false);
  show("profileNoteBox", cfg.showNote !== false);
  show("profileSummaryTipWrap", !!(cfg.summaryTip || "").trim());
  show("profileUseForCheckoutBtn", cfg.showUseCheckoutButton !== false);
  show("profileClearBtn", cfg.showClearButton !== false);
  show("addProfileCustomFieldBtn", cfg.showCustomFields !== false);

  // No modo novo: sem abas criar/editar. Só login quando deslogado; quando logado mostra visão da conta.
  const tabsRow = document.getElementById("profileTabsRow");
  if (tabsRow) tabsRow.style.display = "none";
  show("profileModeLogin", false);
  show("profileModeRegister", false);
  const goReg = document.getElementById("profileGoRegisterBtn"); if (goReg) goReg.style.display = "none";

  // layout: hide summary column if disabled (visão deslogada)
  const layout = document.querySelector(".profile-layout");
  const summary = document.querySelector(".profile-summary-card");
  const logged = isProfileSessionActive(loadBuyerProfile());
  if (summary) summary.style.display = (logged || cfg.showSummary === false) ? "none" : "";
  if (layout) layout.classList.toggle("single-column", logged || cfg.showSummary === false);

  // Garante modo login quando deslogado (sem criar/editar)
  if (!logged) {
    setProfileMode("login");
  }

  // Re-render admin-defined custom fields when config/content changes
  try {
    const p = loadBuyerProfile();
    renderProfileCustomFields(p);
    renderProfileSummary(p);
  } catch (_) {}
}

function initBuyerProfileFeature() {
  const form = document.getElementById("profileForm");
  const loginForm = document.getElementById("profileLoginForm");
  if (!form && !loginForm) return;
  if (form && form.dataset.bound === "1") return;
  if (form) form.dataset.bound = "1";
  if (loginForm) loginForm.dataset.bound = "1";

  document.getElementById("profileModeLogin")?.addEventListener("click", () => setProfileMode("login"));
  document.getElementById("profileModeRegister")?.addEventListener("click", () => setProfileMode("register"));
  document.getElementById("profileGoRegisterBtn")?.addEventListener("click", () => setProfileMode("register"));

  form?.addEventListener("submit", handleProfileSave);
  loginForm?.addEventListener("submit", handleProfileLogin);
  // addProfileCustomFieldBtn removido do site (campos extras são criados no admin)
  document.getElementById("profileClearBtn")?.addEventListener("click", clearBuyerProfile);
  document.getElementById("profileLogoutBtn")?.addEventListener("click", () => {
    clearProfileSession();
    updateProfileSessionUI(loadBuyerProfile());
  });
  document.getElementById("profileLogoutBtnTop")?.addEventListener("click", () => {
    clearProfileSession();
    const wrap = document.getElementById("profileAuthEditWrap");
    if (wrap) wrap.style.display = "";
    const cancel = document.getElementById("profileCancelEditBtn");
    if (cancel) cancel.style.display = "none";
    setProfileMode("login");
    updateProfileSessionUI(loadBuyerProfile());
  });
  document.getElementById("profileEditToggleBtn")?.addEventListener("click", () => {
    const wrap = document.getElementById("profileAuthEditWrap");
    const cancel = document.getElementById("profileCancelEditBtn");
    if (wrap) wrap.style.display = "";
    if (cancel) cancel.style.display = "";
    setProfileMode("register");
    const pfb = document.getElementById("profileFeedback");
    if (pfb) { pfb.textContent = "Edite seus dados e salve."; pfb.className = "form-feedback"; }
  });
  document.getElementById("profileCancelEditBtn")?.addEventListener("click", () => {
    const logged = isProfileSessionActive(loadBuyerProfile());
    const wrap = document.getElementById("profileAuthEditWrap");
    const cancel = document.getElementById("profileCancelEditBtn");
    if (logged) {
      if (wrap) wrap.style.display = "none";
      if (cancel) cancel.style.display = "none";
      updateProfileSessionUI(loadBuyerProfile());
    } else {
      setProfileMode("login");
      if (cancel) cancel.style.display = "none";
    }
  });
  document.getElementById("profileRefreshOrdersBtn")?.addEventListener("click", () => {
    updateProfileSessionUI(loadBuyerProfile());
  });
  document.getElementById("profileUseForCheckoutBtn")?.addEventListener("click", () => {
    saveBuyerProfile(getProfileFromForm());
    applyProfileToCheckout();
    openCart();
  });
  document.getElementById("useProfileInCheckoutBtn")?.addEventListener("click", applyProfileToCheckout);

  // Auto-salvar rascunho ao digitar (sem atrapalhar)
  form?.addEventListener("input", () => {
    const p = getProfileFromForm();
    saveBuyerProfile(p);
    renderProfileSummary(p);
  });

  // Máscara numérica RA/Dígito
  const raLogin = document.getElementById("profileLoginRa");
  const digitLogin = document.getElementById("profileLoginDigit");
  const raEdit = document.getElementById("profileRa");
  const digitEdit = document.getElementById("profileDigit");
  [raLogin, raEdit].forEach(el => el?.addEventListener("input", () => { el.value = sanitizeRa(el.value); }));
  [digitLogin, digitEdit].forEach(el => el?.addEventListener("input", () => { el.value = sanitizeDigit(el.value); }));

  // Upload de foto (conta logada)
  const photoInput = document.getElementById("profilePhotoInput");
  photoInput?.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { alert("Selecione uma imagem."); e.target.value = ""; return; }
    try {
      const dataUrl = await fileToDataUrl(file, { maxDim: 512, maxBytes: 350000, mime: "image/jpeg", quality: 0.86 });
      const p = loadBuyerProfile();
      p.photo = dataUrl;
      saveBuyerProfile(p);
      updateProfileSessionUI(p);
    } catch (err) {
      console.error(err);
      alert("Não foi possível carregar a foto. Tente uma imagem menor.");
    } finally {
      e.target.value = "";
    }
  });

  const saved = loadBuyerProfile();
  renderProfileCustomFields(saved);
  fillProfileForm(saved);
  const session = loadProfileSession();
  const logged = isProfileSessionActive(saved);
  const authWrap = document.getElementById("profileAuthEditWrap");
  const cancelBtn = document.getElementById("profileCancelEditBtn");

  if (logged) {
    if (authWrap) authWrap.style.display = "none";
    if (cancelBtn) cancelBtn.style.display = "none";
  } else {
    if (authWrap) authWrap.style.display = "";
    if (cancelBtn) cancelBtn.style.display = "none";
    if (session?.ra && session?.digito) {
      const raInput = document.getElementById("profileLoginRa"); if (raInput) raInput.value = session.ra;
      const digInput = document.getElementById("profileLoginDigit"); if (digInput) digInput.value = session.digito;
    }
    setProfileMode("login");
  }

  syncCheckoutProfileHint();
  updateProfileSessionUI(saved);
}
