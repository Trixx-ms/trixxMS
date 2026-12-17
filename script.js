function renderTabBlocksHtml(tab) {
  const blocks = Array.isArray(tab && tab.blocks) ? tab.blocks : [];
  if (!blocks.length) return '<p class="content-empty">Nenhum conteúdo adicionado ainda.</p>';

  return blocks.map(block => {
    const type = block && block.type;

    if (type === 'gallery') {
      const urls = Array.isArray(block.urls) ? block.urls : [];
      if (!urls.length) return '<p class="content-empty">Nenhuma imagem adicionada ainda.</p>';
      return `<div class="content-gallery">${urls.map(u => `<figure class="content-media"><img src="${escapeHtml(u)}" alt="Imagem" loading="lazy"></figure>`).join('')}</div>`;
    }

    if (type === 'products') {
      const items = (block && block.name)
        ? [block]
        : (Array.isArray(block && block.items) ? block.items : []);
      if (!items.length) return '<p class="content-empty">Nenhum produto adicionado ainda.</p>';
      return `<div class="content-products">${items.map(p => `<div class="content-product"><h3>${escapeHtml((p && p.name) || 'Produto')}</h3><p class="content-product-price">${escapeHtml((p && p.price) || '')}</p><img src="${escapeHtml((p && p.image) || '')}" alt="${escapeHtml((p && p.icon) || '📦')}" class="content-product-img"></div>`).join('')}</div>`;
    }

    if (type === 'reviews') {
      const items = Array.isArray(block && block.items) ? block.items : [];
      if (!items.length) return '<p class="content-empty">Nenhuma avaliação adicionada ainda.</p>';
      return `<div class="content-reviews">${items.map(r => {
        const rating = Math.max(0, Math.min(5, Number(r && r.rating) || 0));
        return `<div class="content-review"><span class="content-review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span><strong>${escapeHtml((r && r.userName) || 'Cliente')}</strong><p>${escapeHtml((r && r.text) || '')}</p></div>`;
      }).join('')}</div>`;
    }

    if (type === 'video') {
      const url = String((block && block.url) || '');
      // YouTube embed (watch, embed, youtu.be, shorts, live)
      const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      if (yt && yt[1]) {
        return `<div class="content-video"><iframe src="https://www.youtube.com/embed/${escapeHtml(yt[1])}" title="Vídeo" loading="lazy" allowfullscreen></iframe></div>`;
      }
      if (url) {
        return `<div class="content-video"><video src="${escapeHtml(url)}" controls preload="metadata"></video></div>`;
      }
      return '<p class="content-empty">Nenhum vídeo adicionado ainda.</p>';
    }

    return '';
  }).join('');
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
    if (typeof fakeProgressAndFinish === 'function') {
      fakeProgressAndFinish();
    }
  }
}

fallbackTimer = setTimeout(finishIntro, 12000);

function renderCart() {
  if (cartItems) cartItems.style.display = 'block';
  if (cartFooter) cartFooter.style.display = 'block';

  const products = (_cachedContent && Array.isArray(_cachedContent.products)) ? _cachedContent.products : [];
  let total = 0;

  if (cartItems) {
    cartItems.innerHTML = cart.map(item => {
      const product = products.find(p => p.id === item.productId);
      const priceStr = product ? (product.price || '0') : '0';
      const normalizedPrice = String(priceStr).replace(/\s+/g, '').replace(',', '.').replace(/[^0-9.-]/g, '');
      const unitPrice = parseFloat(normalizedPrice) || 0;
      const qty = Number(item.quantity) || 1;
      const priceNum = unitPrice * qty;
      total += priceNum;

      return `<div class="cart-item"><span class="cart-item-name">${escapeHtml(product ? product.name : 'Produto')}</span> <span class="cart-item-qty">Qtd: ${escapeHtml(String(qty))}</span> <span class="cart-item-price">R$ ${priceNum.toFixed(2)}</span> <button class="btn btn-ghost btn-sm cart-remove" data-product-id="${escapeHtml(String(item.productId || ''))}">Remover</button></div>`;
    }).join('');
  }

  if (cartTotal) cartTotal.textContent = total.toFixed(2);

  if (checkoutBtn) {
    checkoutBtn.onclick = () => {
      if (window.confirm('Confirmar pedido?')) {
        // Aqui seria enviado para o Firebase/Backend
        saveJSON(ORDERS_KEY, [...loadJSON(ORDERS_KEY, []), {
          id: uid(),
          items: cart,
          total,
          status: 'pendente',
          createdAt: new Date().toISOString()
        }]);
        saveJSON('site_demo_cart_v1', []);
        renderCart();
      }
    };
  }
}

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

    renderCart();

    // Deep-link initial tab via hash
    const hashTab = window.location.hash.replace('#', '');
    if (hashTab && document.getElementById(`tab-${hashTab}`)) switchTab(hashTab);
  } catch (e) {
    console.error('Erro ao inicializar site:', e);
  }
})();

// ========== Quick edit (admin only) ==========
