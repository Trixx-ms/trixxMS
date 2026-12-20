// Catalogo de Servicos - carrinho acumulativo
(() => {
  'use strict';

  const SERVICES = [
    { id: 'alura', name: 'ALURA', category: 'Plataformas', price: 29.90,
      description: 'Acesso a cursos e trilhas de tecnologia para estudar no seu ritmo e desenvolver novas habilidades.',
      details: 'Plataforma de aprendizado com conteudos de programacao, dados, UX e muito mais. Ideal para evoluir com autonomia e praticar com atividades guiadas.',
      rating: 4.8, reviewsCount: 124,
      reviews: [{ name: 'Mariana S.', text: 'Conteudo excelente e muito organizado.' }, { name: 'Joao P.', text: 'Ajudou bastante nos estudos de tecnologia.' }] },
    { id: 'speak', name: 'SPEAK', category: 'Plataformas', price: 24.90,
      description: 'Pratica de idiomas com atividades focadas em conversacao e compreensao do dia a dia.',
      details: 'Ferramenta para treinar ingles com atividades praticas, vocabulario e exercicios de escuta para o cotidiano.',
      rating: 4.6, reviewsCount: 98,
      reviews: [{ name: 'Carla M.', text: 'Muito bom para praticar ingles todo dia.' }, { name: 'Rafael L.', text: 'Interface simples e atividades uteis.' }] },
    { id: 'leia-sp', name: 'LEIA SP', category: 'Plataformas', price: 19.90,
      description: 'Plataforma de leitura com acervo digital para incentivar o habito de ler e ampliar repertorio.',
      details: 'Acesso a livros e materiais de leitura para apoiar projetos escolares e estimular o habito de leitura.',
      rating: 4.7, reviewsCount: 87,
      reviews: [{ name: 'Ana P.', text: 'Tem bastante variedade de livros.' }, { name: 'Lucas R.', text: 'Facil de usar e bem util para a escola.' }] },
    { id: 'matific', name: 'MATIFIC', category: 'Plataformas', price: 34.90,
      description: 'Atividades interativas de matematica para aprender de forma pratica, visual e divertida.',
      details: 'Plataforma com jogos e desafios matematicos que ajudam a fixar conceitos com pratica guiada.',
      rating: 4.9, reviewsCount: 143,
      reviews: [{ name: 'Beatriz C.', text: 'Matematica ficou muito mais facil e divertida.' }, { name: 'Diego T.', text: 'Otimo para treinar logica e exercicios.' }] },
    { id: 'tarefa-simples', name: 'Tarefa simples', category: 'Atividades', price: 9.90,
      description: 'Apoio para realizacao de uma tarefa objetiva, com orientacao clara e entrega rapida.',
      details: 'Servico para tarefas pontuais: organizacao, resolucao orientada e apoio para concluir atividades simples com rapidez.',
      rating: 4.5, reviewsCount: 56,
      reviews: [{ name: 'Fernanda A.', text: 'Resolveu minha duvida rapidinho.' }, { name: 'Pedro H.', text: 'Bom custo-beneficio.' }] },
    { id: 'orientacao-redacao', name: 'Orientacao de redacao', category: 'Redação', price: 14.90,
      description: 'Orientacao para estruturar sua redacao, organizar ideias e melhorar argumentos.',
      details: 'Acompanhamento para planejar a redacao: tese, argumentos, estrutura de paragrafos e proposta de intervencao.',
      rating: 4.8, reviewsCount: 72,
      reviews: [{ name: 'Juliana F.', text: 'Me ajudou a organizar as ideias.' }, { name: 'Bruno K.', text: 'A orientacao foi direta e muito util.' }] },
    { id: 'correcao-feedback-redacao', name: 'Correcao e feedback de redacao', category: 'Redação', price: 19.90,
      description: 'Correcao detalhada com comentarios praticos para evoluir sua escrita na proxima versao.',
      details: 'Revisao completa da redacao com feedback por criterio, pontos fortes e sugestoes objetivas de melhoria para a proxima versao.',
      rating: 4.9, reviewsCount: 109,
      reviews: [{ name: 'Camila V.', text: 'Feedback claro e me ajudou a melhorar muito.' }, { name: 'Igor N.', text: 'Correcao bem detalhada, valeu a pena.' }] }
  ];

  const state = { search: '', category: 'Todos', cart: loadCart() };

  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtBRL = (n) => BRL.format(Number(n) || 0);
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function loadCart() {
    try {
      const raw = localStorage.getItem('catalog_cart_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return {};
      const validIds = new Set(SERVICES.map(s => s.id));
      const clean = {};
      for (const [id, qty] of Object.entries(parsed)) {
        if (validIds.has(id) && Number.isFinite(Number(qty)) && Number(qty) > 0) clean[id] = Math.floor(Number(qty));
      }
      return clean;
    } catch { return {}; }
  }
  function saveCart() { localStorage.setItem('catalog_cart_v1', JSON.stringify(state.cart)); }
  function getService(id) { return SERVICES.find(s => s.id === id) || null; }
  function cartQty(id) { return Number(state.cart[id] || 0); }
  function cartTotalQty() { return Object.values(state.cart).reduce((sum, q) => sum + (Number(q) || 0), 0); }
  function cartTotalValue() { return Object.entries(state.cart).reduce((sum, [id, q]) => { const s = getService(id); return sum + (s ? s.price * (Number(q) || 0) : 0); }, 0); }
  function cartItemsDetailed() {
    return Object.entries(state.cart).map(([id, qty]) => {
      const service = getService(id);
      if (!service) return null;
      const quantity = Number(qty) || 0;
      return { ...service, quantity, subtotal: service.price * quantity };
    }).filter(Boolean);
  }

  function getCategories() { return ['Todos', ...Array.from(new Set(SERVICES.map(s => s.category)))]; }
  function getFilteredServices() {
    const q = state.search.trim().toLowerCase();
    return SERVICES.filter(s => {
      const matchesCategory = state.category === 'Todos' || s.category === state.category;
      const hay = `${s.name} ${s.description} ${s.category}`.toLowerCase();
      return matchesCategory && (!q || hay.includes(q));
    });
  }

  function renderCategoryFilters() {
    const wrap = $('categoryFilters');
    wrap.innerHTML = getCategories().map(cat => {
      const active = cat === state.category ? 'active' : '';
      const count = cat === 'Todos' ? SERVICES.length : SERVICES.filter(s => s.category === cat).length;
      return `<button type="button" class="filter-pill ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)} <span class="pill-count">${count}</span></button>`;
    }).join('');
    wrap.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => {
      state.category = btn.getAttribute('data-category') || 'Todos';
      renderCategoryFilters();
      renderServices();
    }));
  }

  function renderServices() {
    const grid = $('servicesGrid');
    const empty = $('emptyState');
    const list = getFilteredServices();
    $('resultsCount').textContent = `${list.length} ${list.length === 1 ? 'servico' : 'servicos'}`;
    if (!list.length) { grid.innerHTML = ''; empty.style.display = 'flex'; return; }
    empty.style.display = 'none';
    grid.innerHTML = list.map(service => buildServiceCard(service)).join('');

    grid.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add'))));
    grid.querySelectorAll('[data-inc]').forEach(btn => btn.addEventListener('click', () => addToCart(btn.getAttribute('data-inc'))));
    grid.querySelectorAll('[data-dec]').forEach(btn => btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-dec'))));
    grid.querySelectorAll('[data-details]').forEach(btn => btn.addEventListener('click', () => openInfoModal(btn.getAttribute('data-details'), 'details')));
    grid.querySelectorAll('[data-reviews]').forEach(btn => btn.addEventListener('click', () => openInfoModal(btn.getAttribute('data-reviews'), 'reviews')));
  }

  function buildServiceCard(service) {
    const qty = cartQty(service.id);
    const inCart = qty > 0;
    const actionHtml = inCart ? `
      <div class="card-purchase-row in-cart">
        <span class="in-cart-label"><span class="in-cart-dot" aria-hidden="true"></span>No carrinho</span>
        <div class="qty-control" aria-label="Controle de quantidade">
          <button type="button" class="qty-btn" data-dec="${escapeHtml(service.id)}" aria-label="Diminuir quantidade">−</button>
          <span class="qty-value" aria-live="polite">${qty}</span>
          <button type="button" class="qty-btn qty-btn-plus" data-inc="${escapeHtml(service.id)}" aria-label="Aumentar quantidade">+</button>
        </div>
      </div>` : `
      <div class="card-purchase-row">
        <button type="button" class="btn-primary btn-add" data-add="${escapeHtml(service.id)}">
          <span class="btn-plus" aria-hidden="true">+</span> Adicionar ao carrinho
        </button>
      </div>`;

    return `
      <article class="service-card ${inCart ? 'is-in-cart' : ''}">
        <div class="card-top">
          <span class="card-category">${escapeHtml(service.category)}</span>
          <span class="card-price">${fmtBRL(service.price)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(service.name)}</h3>
        <p class="card-desc">${escapeHtml(service.description)}</p>
        <div class="card-secondary-actions">
          <button type="button" class="link-action" data-details="${escapeHtml(service.id)}">Ver detalhes</button>
          <span class="action-sep" aria-hidden="true">•</span>
          <button type="button" class="link-action" data-reviews="${escapeHtml(service.id)}">Avaliacoes (${service.reviewsCount})</button>
        </div>
        ${actionHtml}
      </article>`;
  }

  function addToCart(id) {
    const service = getService(id);
    if (!service) return;
    state.cart[id] = cartQty(id) + 1;
    saveCart();
    syncUI();
    pulseBadge();
  }
  function decrementFromCart(id) {
    if (!state.cart[id]) return;
    const next = cartQty(id) - 1;
    if (next <= 0) delete state.cart[id]; else state.cart[id] = next;
    saveCart();
    syncUI();
  }
  function setCartQty(id, qty) {
    const n = Math.floor(Number(qty));
    if (!getService(id)) return;
    if (!Number.isFinite(n) || n <= 0) delete state.cart[id]; else state.cart[id] = n;
    saveCart();
    syncUI();
  }
  function clearCart() { state.cart = {}; saveCart(); syncUI(); }

  function renderCart() {
    const listEl = $('cartItems');
    const emptyEl = $('cartEmpty');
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
              <span class="cart-item-category">${escapeHtml(item.category)}</span>
              <h4 class="cart-item-name">${escapeHtml(item.name)}</h4>
              <p class="cart-item-unit">${fmtBRL(item.price)} / unidade</p>
            </div>
            <button type="button" class="cart-remove" data-remove="${escapeHtml(item.id)}" aria-label="Remover ${escapeHtml(item.name)}" title="Remover">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
          </div>
          <div class="cart-item-bottom">
            <div class="qty-control qty-control-sm">
              <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.id)}" aria-label="Diminuir quantidade">−</button>
              <span class="qty-value">${item.quantity}</span>
              <button type="button" class="qty-btn qty-btn-plus" data-cart-inc="${escapeHtml(item.id)}" aria-label="Aumentar quantidade">+</button>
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
    $('cartTotalQty').textContent = String(cartTotalQty());
    $('cartTotalValue').textContent = fmtBRL(cartTotalValue());
  }

  function renderHeaderCart() {
    const count = cartTotalQty();
    $('cartBadge').textContent = String(count);
    $('heroCartCount').textContent = String(count);
    $('cartTrigger').classList.toggle('has-items', count > 0);
  }
  function pulseBadge() {
    const badge = $('cartBadge');
    badge.classList.remove('pulse');
    void badge.offsetWidth;
    badge.classList.add('pulse');
  }
  function syncUI() { renderHeaderCart(); renderCart(); renderServices(); }

  function openInfoModal(serviceId, mode) {
    const service = getService(serviceId);
    if (!service) return;
    const overlay = $('infoOverlay');
    const title = $('infoTitle');
    const eyebrow = $('infoEyebrow');
    const body = $('infoBody');

    if (mode === 'reviews') {
      eyebrow.textContent = 'Avaliacoes';
      title.textContent = service.name;
      const stars = renderStars(service.rating);
      const reviewsHtml = (service.reviews || []).map(r => `
        <div class="review-item">
          <div class="review-item-head"><strong>${escapeHtml(r.name)}</strong><span class="review-stars-sm">★★★★★</span></div>
          <p>${escapeHtml(r.text)}</p>
        </div>`).join('');
      body.innerHTML = `
        <div class="info-meta-row"><span class="card-category">${escapeHtml(service.category)}</span><span class="card-price">${fmtBRL(service.price)}</span></div>
        <div class="rating-summary">
          <div class="rating-score">${service.rating.toFixed(1)}</div>
          <div><div class="rating-stars" aria-label="Nota ${service.rating} de 5">${stars}</div><p class="rating-count">${service.reviewsCount} avaliacoes</p></div>
        </div>
        <div class="reviews-list">${reviewsHtml || '<p class="muted">Ainda nao ha avaliacoes.</p>'}</div>`;
    } else {
      eyebrow.textContent = 'Detalhes do servico';
      title.textContent = service.name;
      body.innerHTML = `
        <div class="info-meta-row"><span class="card-category">${escapeHtml(service.category)}</span><span class="card-price">${fmtBRL(service.price)}</span></div>
        <p class="info-desc">${escapeHtml(service.details || service.description)}</p>
        <div class="info-box">
          <div class="info-box-row"><span>Categoria</span><strong>${escapeHtml(service.category)}</strong></div>
          <div class="info-box-row"><span>Preco unitario</span><strong class="price-green">${fmtBRL(service.price)}</strong></div>
          <div class="info-box-row"><span>Avaliacao</span><strong>${service.rating.toFixed(1)} / 5 (${service.reviewsCount})</strong></div>
        </div>`;
    }

    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }
  function closeInfoModal() { const overlay = $('infoOverlay'); overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); releaseBodyLock(); }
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
    $('cartOverlay').classList.add('show');
    $('cartOverlay').setAttribute('aria-hidden', 'false');
    $('cartTrigger').setAttribute('aria-expanded', 'true');
    document.body.classList.add('modal-open');
    renderCart();
    $('cartClose').focus({ preventScroll: true });
  }
  function closeCart() {
    $('cartOverlay').classList.remove('show');
    $('cartOverlay').setAttribute('aria-hidden', 'true');
    $('cartTrigger').setAttribute('aria-expanded', 'false');
    releaseBodyLock();
  }
  function releaseBodyLock() {
    const cartOpen = $('cartOverlay').classList.contains('show');
    const infoOpen = $('infoOverlay').classList.contains('show');
    const successOpen = $('successOverlay').classList.contains('show');
    if (!cartOpen && !infoOpen && !successOpen) document.body.classList.remove('modal-open');
  }

  function handleCheckout() {
    const feedback = $('checkoutFeedback');
    const buyerInput = $('buyerId');
    const buyer = buyerInput.value.trim();
    const items = cartItemsDetailed();
    feedback.textContent = '';
    feedback.className = 'form-feedback';

    if (!items.length) { feedback.textContent = 'Seu carrinho esta vazio. Adicione um servico antes de finalizar.'; feedback.classList.add('error'); return; }
    if (!buyer) { feedback.textContent = 'Informe sua identificacao (RA, nome ou usuario) para continuar.'; feedback.classList.add('error'); buyerInput.focus(); return; }

    const order = {
      id: makeOrderId(),
      buyer,
      createdAt: new Date(),
      items: items.map(i => ({ id: i.id, name: i.name, category: i.category, price: i.price, quantity: i.quantity, subtotal: i.subtotal })),
      totalQty: cartTotalQty(),
      totalValue: cartTotalValue()
    };

    saveOrderHistory(order);
    showSuccessModal(order);
    clearCart();
    buyerInput.value = '';
    feedback.textContent = '';
    feedback.className = 'form-feedback';
    closeCart();
  }

  function makeOrderId() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `PED-${stamp}-${rand}`;
  }
  function saveOrderHistory(order) {
    try {
      const raw = localStorage.getItem('catalog_orders_v1');
      const list = raw ? JSON.parse(raw) : [];
      const next = Array.isArray(list) ? list : [];
      next.unshift({ ...order, createdAt: order.createdAt.toISOString() });
      localStorage.setItem('catalog_orders_v1', JSON.stringify(next.slice(0, 20)));
    } catch { /* ignore */ }
  }

  function showSuccessModal(order) {
    const overlay = $('successOverlay');
    const summary = $('orderSummary');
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
        <div class="summary-row"><span>Identificacao</span><strong>${escapeHtml(order.buyer)}</strong></div>
        <div class="summary-row"><span>Data</span><strong>${escapeHtml(dateStr)}</strong></div>
      </div>
      <div class="summary-divider"></div>
      <div class="summary-items">${itemsHtml}</div>
      <div class="summary-divider"></div>
      <div class="summary-row"><span>Total de itens</span><strong>${order.totalQty}</strong></div>
      <div class="summary-row summary-row-total"><span>Valor total</span><strong>${fmtBRL(order.totalValue)}</strong></div>`;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('successClose').focus({ preventScroll: true });
  }
  function closeSuccessModal() { $('successOverlay').classList.remove('show'); $('successOverlay').setAttribute('aria-hidden', 'true'); releaseBodyLock(); }

  function bindEvents() {
    $('searchInput').addEventListener('input', (e) => { state.search = e.target.value || ''; renderServices(); });
    $('cartTrigger').addEventListener('click', openCart);
    $('cartClose').addEventListener('click', closeCart);
    $('cartOverlay').addEventListener('click', (e) => { if (e.target === $('cartOverlay')) closeCart(); });
    $('infoClose').addEventListener('click', closeInfoModal);
    $('infoClose2').addEventListener('click', closeInfoModal);
    $('infoOverlay').addEventListener('click', (e) => { if (e.target === $('infoOverlay')) closeInfoModal(); });
    $('successClose').addEventListener('click', closeSuccessModal);
    $('successOverlay').addEventListener('click', (e) => { if (e.target === $('successOverlay')) closeSuccessModal(); });
    $('checkoutBtn').addEventListener('click', handleCheckout);
    $('buyerId').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleCheckout(); } });
    $('buyerId').addEventListener('input', () => { const fb = $('checkoutFeedback'); if (fb.classList.contains('error')) { fb.textContent = ''; fb.className = 'form-feedback'; } });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('successOverlay').classList.contains('show')) { closeSuccessModal(); return; }
      if ($('infoOverlay').classList.contains('show')) { closeInfoModal(); return; }
      if ($('cartOverlay').classList.contains('show')) { closeCart(); return; }
    });
  }

  function init() { bindEvents(); renderCategoryFilters(); syncUI(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
