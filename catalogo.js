// Catalogo de Servicos - carrinho acumulativo
(() => {
  'use strict';

  // ---------- Dados iniciais ----------
  const SERVICES = [
    {
      id: 'alura',
      name: 'ALURA',
      category: 'Plataformas',
      price: 29.90,
      description: 'Acesso a cursos e trilhas de tecnologia para estudar no seu ritmo e desenvolver novas habilidades.',
      details: 'Plataforma de aprendizado com conteudos de programacao, dados, UX e muito mais. Ideal para quem quer evoluir com autonomia.',
      rating: 4.8,
      reviewsCount: 124,
      reviews: [
        { name: 'Mariana S.', text: 'Conteudo excelente e muito organizado.' },
        { name: 'Joao P.', text: 'Ajudou bastante nos estudos de tecnologia.' }
      ]
    },
    {
      id: 'speak',
      name: 'SPEAK',
      category: 'Plataformas',
      price: 24.90,
      description: 'Pratica de idiomas com atividades focadas em conversacao e compreensao do dia a dia.',
      details: 'Ferramenta para treinar ingles com atividades praticas, vocabulario e exercicios de escuta/fala para o cotidiano.',
      rating: 4.6,
      reviewsCount: 98,
      reviews: [
        { name: 'Carla M.', text: 'Muito bom para praticar ingles todo dia.' },
        { name: 'Rafael L.', text: 'Interface simples e atividades uteis.' }
      ]
    },
    {
      id: 'leia-sp',
      name: 'LEIA SP',
      category: 'Plataformas',
      price: 19.90,
      description: 'Plataforma de leitura com acervo digital para incentivar o habito de ler e ampliar repertorio.',
      details: 'Acesso a livros e materiais de leitura para apoiar projetos escolares e estimular o habito de leitura.',
      rating: 4.7,
      reviewsCount: 87,
      reviews: [
        { name: 'Ana P.', text: 'Tem bastante variedade de livros.' },
        { name: 'Lucas R.', text: 'Facil de usar e bem util para a escola.' }
      ]
    },
    {
      id: 'matific',
      name: 'MATIFIC',
      category: 'Plataformas',
      price: 34.90,
      description: 'Atividades interativas de matematica para aprender de forma pratica, visual e divertida.',
      details: 'Plataforma com jogos e desafios matematicos que ajudam a fixar conceitos com pratica guiada.',
      rating: 4.9,
      reviewsCount: 143,
      reviews: [
        { name: 'Beatriz C.', text: 'Matematica ficou muito mais facil e divertida.' },
        { name: 'Diego T.', text: 'Otimo para treinar logica e exercicios.' }
      ]
    },
    {
      id: 'tarefa-simples',
      name: 'Tarefa simples',
      category: 'Atividades',
      price: 9.90,
      description: 'Apoio para realizacao de uma tarefa objetiva, com orientacao clara e entrega rapida.',
      details: 'Servico para tarefas pontuais: organizacao, resolucao orientada e apoio para concluir atividades simples.',
      rating: 4.5,
      reviewsCount: 56,
      reviews: [
        { name: 'Fernanda A.', text: 'Resolveu minha duvida rapidinho.' },
        { name: 'Pedro H.', text: 'Bom custo-beneficio.' }
      ]
    },
    {
      id: 'orientacao-redacao',
      name: 'Orientacao de redacao',
      category: 'Redação',
      price: 14.90,
      description: 'Orientacao para estruturar sua redacao, organizar ideias e melhorar argumentos.',
      details: 'Acompanhamento para planejar a redacao: tese, argumentos, estrutura de paragrafos e proposta de intervencao.',
      rating: 4.8,
      reviewsCount: 72,
      reviews: [
        { name: 'Juliana F.', text: 'Me ajudou a organizar as ideias.' },
        { name: 'Bruno K.', text: 'A orientacao foi direta e muito util.' }
      ]
    },
    {
      id: 'correcao-feedback-redacao',
      name: 'Correcao e feedback de redacao',
      category: 'Redação',
      price: 19.90,
      description: 'Correcao detalhada com comentarios praticos para evoluir sua escrita na proxima versao.',
      details: 'Revisao completa da redacao com feedback por criterio, pontos fortes e sugestoes objetivas de melhoria.',
      rating: 4.9,
      reviewsCount: 109,
      reviews: [
        { name: 'Camila V.', text: 'Feedback claro e me ajudou a melhorar muito.' },
        { name: 'Igor N.', text: 'Correcao bem detalhada, valeu a pena.' }
      ]
    }
  ];

  // ---------- Estado ----------
  const state = {
    search: '',
    category: 'Todos',
    cart: loadCart() // { [id]: quantity }
  };

  // ---------- Util ----------
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtBRL = (n) => BRL.format(Number(n) || 0);
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function loadCart() {
    try {
      const raw = localStorage.getItem('catalog_cart_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return {};
      // keep only valid service ids and positive integer qty
      const validIds = new Set(SERVICES.map(s => s.id));
      const clean = {};
      for (const [id, qty] of Object.entries(parsed)) {
        if (validIds.has(id) && Number.isFinite(Number(qty)) && Number(qty) > 0) {
          clean[id] = Math.floor(Number(qty));
        }
      }
      return clean;
    } catch {
      return {};
    }
  }

  function saveCart() {
    localStorage.setItem('catalog_cart_v1', JSON.stringify(state.cart));
  }

  function getService(id) {
    return SERVICES.find(s => s.id === id) || null;
  }

  function cartQty(id) {
    return Number(state.cart[id] || 0);
  }

  function cartTotalQty() {
    return Object.values(state.cart).reduce((sum, q) => sum + (Number(q) || 0), 0);
  }

  function cartTotalValue() {
    return Object.entries(state.cart).reduce((sum, [id, q]) => {
      const s = getService(id);
      return sum + (s ? s.price * (Number(q) || 0) : 0);
    }, 0);
  }

  function cartItemsDetailed() {
    return Object.entries(state.cart)
      .map(([id, qty]) => {
        const service = getService(id);
        if (!service) return null;
        const quantity = Number(qty) || 0;
        return {
          ...service,
          quantity,
          subtotal: service.price * quantity
        };
      })
      .filter(Boolean);
  }

  // ---------- Filtros ----------
  function getCategories() {
    const cats = Array.from(new Set(SERVICES.map(s => s.category)));
    return ['Todos', ...cats];
  }

  function getFilteredServices() {
    const q = state.search.trim().toLowerCase();
    return SERVICES.filter(s => {
      const matchesCategory = state.category === 'Todos' || s.category === state.category;
      const hay = `${s.name} ${s.description} ${s.category}`.toLowerCase();
      const matchesSearch = !q || hay.includes(q);
      return matchesCategory && matchesSearch;
    });
  }

  // ---------- Render: categorias ----------
  function renderCategoryFilters() {
    const wrap = $('categoryFilters');
    const cats = getCategories();
    wrap.innerHTML = cats.map(cat => {
      const active = cat === state.category ? 'active' : '';
      return `<button type="button" class="filter-pill ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
    }).join('');

    wrap.querySelectorAll('[data-category]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-category') || 'Todos';
        renderCategoryFilters();
        renderServices();
      });
    });
  }

  // ---------- Render: cards ----------
  function renderServices() {
    const grid = $('servicesGrid');
    const empty = $('emptyState');
    const list = getFilteredServices();

    $('resultsCount').textContent = `${list.length} ${list.length === 1 ? 'servico' : 'servicos'}`;

    if (!list.length) {
      grid.innerHTML = '';
      empty.style.display = 'flex';
      return;
    }

    empty.style.display = 'none';
    grid.innerHTML = list.map(service => buildServiceCard(service)).join('');

    // wire actions
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add')));
    });
    grid.querySelectorAll('[data-inc]').forEach(btn => {
      btn.addEventListener('click', () => addToCart(btn.getAttribute('data-inc')));
    });
    grid.querySelectorAll('[data-dec]').forEach(btn => {
      btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-dec')));
    });
    grid.querySelectorAll('[data-details]').forEach(btn => {
      btn.addEventListener('click', () => openInfoModal(btn.getAttribute('data-details'), 'details'));
    });
    grid.querySelectorAll('[data-reviews]').forEach(btn => {
      btn.addEventListener('click', () => openInfoModal(btn.getAttribute('data-reviews'), 'reviews'));
    });
  }

  function buildServiceCard(service) {
    const qty = cartQty(service.id);
    const inCart = qty > 0;

    const actionHtml = inCart
      ? `
        <div class="card-purchase-row in-cart">
          <span class="in-cart-label" aria-label="Item no carrinho">
            <span class="in-cart-dot" aria-hidden="true"></span>
            No carrinho
          </span>
          <div class="qty-control" aria-label="Controle de quantidade">
            <button type="button" class="qty-btn" data-dec="${escapeHtml(service.id)}" aria-label="Diminuir quantidade">−</button>
            <span class="qty-value" aria-live="polite">${qty}</span>
            <button type="button" class="qty-btn qty-btn-plus" data-inc="${escapeHtml(service.id)}" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>
      `
      : `
        <div class="card-purchase-row">
          <button type="button" class="btn-primary btn-add" data-add="${escapeHtml(service.id)}">
            <span class="btn-plus" aria-hidden="true">+</span>
            Adicionar ao carrinho
          </button>
        </div>
      `;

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
      </article>
    `;
  }
  // ---------- Carrinho (operacoes) ----------
  function addToCart(id) {
    const service = getService(id);
    if (!service) return;
    state.cart[id] = cartQty(id) + 1;
    saveCart();
    syncUI();
    // feedback sutil: se drawer estiver fechado, piscar badge
    pulseBadge();
  }

  function decrementFromCart(id) {
    if (!state.cart[id]) return;
    const next = cartQty(id) - 1;
    if (next <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id] = next;
    }
    saveCart();
    syncUI();
  }

  function setCartQty(id, qty) {
    const n = Math.floor(Number(qty));
    if (!getService(id)) return;
    if (!Number.isFinite(n) || n <= 0) delete state.cart[id];
    else state.cart[id] = n;
    saveCart();
    syncUI();
  }

  function clearCart() {
    state.cart = {};
    saveCart();
    syncUI();
  }

  // ---------- Render: carrinho ----------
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
              <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.id)}" aria-label="Diminuir quantidade">âˆ’</button>
              <span class="qty-value">${item.quantity}</span>
              <button type="button" class="qty-btn qty-btn-plus" data-cart-inc="${escapeHtml(item.id)}" aria-label="Aumentar quantidade">+</button>
            </div>
            <div class="cart-item-subtotal">
              <span>Subtotal</span>
              <strong>${fmtBRL(item.subtotal)}</strong>
            </div>
          </div>
        </div>
      `).join('');

      listEl.querySelectorAll('[data-cart-inc]').forEach(btn => {
        btn.addEventListener('click', () => addToCart(btn.getAttribute('data-cart-inc')));
      });
      listEl.querySelectorAll('[data-cart-dec]').forEach(btn => {
        btn.addEventListener('click', () => decrementFromCart(btn.getAttribute('data-cart-dec')));
      });
      listEl.querySelectorAll('[data-remove]').forEach(btn => {
        btn.addEventListener('click', () => setCartQty(btn.getAttribute('data-remove'), 0));
      });
    }

    $('cartTotalQty').textContent = String(cartTotalQty());
    $('cartTotalValue').textContent = fmtBRL(cartTotalValue());
  }

  function renderHeaderCart() {
    const count = cartTotalQty();
    $('cartBadge').textContent = String(count);
    $('heroCartCount').textContent = String(count);
    const trigger = $('cartTrigger');
    trigger.classList.toggle('has-items', count > 0);
  }

  function pulseBadge() {
    const badge = $('cartBadge');
    badge.classList.remove('pulse');
    // force reflow
    void badge.offsetWidth;
    badge.classList.add('pulse');
  }

  function syncUI() {
    renderHeaderCart();
    renderCart();
    renderServices(); // atualiza estado dos botoes/controles nos cards
  }
