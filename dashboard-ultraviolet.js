/**
 * Ultra Violet Admin Dashboard
 * Handles UI interactions: navigation, chart, ring, slider, controls, feed, toasts.
 */
(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const toastWrap = $('#toastWrap');

  function showToast(title, msg) {
    if (!toastWrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-title">${escapeHtml(title)}</span><span class="toast-msg">${escapeHtml(msg)}</span>`;
    toastWrap.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- Mobile sidebar ----------
  const sidebar = $('.sidebar');
  const overlay = $('#sidebarOverlay');
  const mobileMenuBtn = $('#mobileMenuBtn');

  function openSidebar() {
    sidebar?.classList.add('open');
    overlay?.classList.add('show');
    mobileMenuBtn?.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('show');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  }
  mobileMenuBtn?.addEventListener('click', () => {
    sidebar?.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  overlay?.addEventListener('click', closeSidebar);
  window.addEventListener('resize', () => { if (window.innerWidth > 980) closeSidebar(); });

  // ---------- Sidebar nav ----------
  const pageTitle = $('.page-title');
  const pageNames = {
    overview: ['Visão geral', 'do workspace'],
    users: ['Usuários', 'e equipe'],
    reports: ['Relatórios', 'e análises'],
    notifications: ['Notificações', 'do sistema'],
    settings: ['Configurações', 'do painel'],
    logs: ['Logs', 'e auditoria']
  };

  $$('.nav-item[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const key = btn.dataset.page;
      const name = pageNames[key] || ['Painel', ''];
      if (pageTitle) pageTitle.innerHTML = `${escapeHtml(name[0])} <span class="page-title-dim">${escapeHtml(name[1])}</span>`;
      syncPillsToPage(key);
      closeSidebar();
      showToast('Navegação', `Você abriu: ${name[0]}.`);
    });
  });

  // ---------- Top pill tabs / filter ----------
  const pillTabs = $$('.pill-tab[data-filter]');
  const metricMap = {
    overview: { users: '2.847', revenue: 'R$ 128k', uptime: '99,98%', tickets: '14', usersDelta: '+12%', revDelta: '+8,4%', upDelta: 'estável', tickDelta: '-3' },
    sales:    { users: '1.920', revenue: 'R$ 84,3k', uptime: '99,99%', tickets: '6',  usersDelta: '+9%',  revDelta: '+18,2%', upDelta: 'estável', tickDelta: '-2' },
    system:   { users: '312',   revenue: 'R$ 0',    uptime: '98,40%', tickets: '9',  usersDelta: '+2%',  revDelta: '—',      upDelta: 'alerta',  tickDelta: '+1' },
    team:     { users: '24',    revenue: 'R$ 0',    uptime: '100%',   tickets: '3',  usersDelta: '+1',   revDelta: '—',      upDelta: 'ok',      tickDelta: '-1' }
  };

  function setPillActive(filter) {
    pillTabs.forEach(tab => {
      const isActive = tab.dataset.filter === filter;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
  }

  function applyFilter(filter) {
    const m = metricMap[filter] || metricMap.overview;
    setText('#metricUsers', m.users);
    setText('#metricRevenue', m.revenue);
    setText('#metricUptime', m.uptime);
    setText('#metricTickets', m.tickets);

    const deltas = $$('.metric-pill-delta');
    if (deltas[0]) { deltas[0].textContent = m.usersDelta; deltas[0].className = 'metric-pill-delta up'; }
    if (deltas[1]) { deltas[1].textContent = m.revDelta; deltas[1].className = 'metric-pill-delta ' + (m.revDelta === '—' ? 'neutral' : 'up'); }
    if (deltas[2]) { deltas[2].textContent = m.upDelta; deltas[2].className = 'metric-pill-delta ' + (m.upDelta === 'alerta' ? 'down' : 'neutral'); }
    if (deltas[3]) { deltas[3].textContent = m.tickDelta; deltas[3].className = 'metric-pill-delta ' + (String(m.tickDelta).startsWith('-') ? 'down' : 'neutral'); }

    if (filter === 'system') {
      setText('#planBadge', 'Infra');
      setText('.ring-label', 'saúde');
      animateRing(98.4);
      setText('#ringPercent', '98%');
    } else if (filter === 'team') {
      setText('#planBadge', 'Equipe');
      setText('.ring-label', 'da meta');
      animateRing(84.3);
      setText('#ringPercent', '84%');
    } else {
      setText('#planBadge', 'Pro');
      setText('.ring-label', 'da meta');
      animateRing(84.3);
      setText('#ringPercent', '84%');
    }

    currentFeedFilter = (filter === 'system') ? 'alerts' : 'all';
    $$('.feed-tab').forEach(t => t.classList.toggle('active', t.dataset.feed === currentFeedFilter));
    renderActivity();
  }

  function syncPillsToPage(pageKey) {
    const map = { overview: 'overview', users: 'team', reports: 'sales', notifications: 'system', settings: 'system', logs: 'system' };
    const filter = map[pageKey] || 'overview';
    setPillActive(filter);
    applyFilter(filter);
  }

  pillTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter;
      setPillActive(filter);
      applyFilter(filter);
    });
  });

  function setText(sel, value) {
    const el = $(sel);
    if (el) el.textContent = value;
  }

  // ---------- Progress ring ----------
  const ring = $('#goalRing');
  const ringPercent = $('#ringPercent');
  const circumference = 2 * Math.PI * 50; // r=50

  function animateRing(percent) {
    if (!ring) return;
    const clamped = Math.max(0, Math.min(100, percent));
    const offset = circumference * (1 - clamped / 100);
    ring.style.strokeDasharray = String(circumference.toFixed(2));
    ring.style.strokeDashoffset = String(circumference.toFixed(2));
    requestAnimationFrame(() => {
      ring.style.strokeDashoffset = String(offset.toFixed(2));
    });
    animateNumber(ringPercent, 0, Math.round(clamped), 1200, '%');
  }

  function animateNumber(el, from, to, duration, suffix = '') {
    if (!el) return;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(from + (to - from) * eased);
      el.textContent = val + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------- Bar chart ----------
  const chartData = [
    { label: 'Seg', value: 180, prev: 150 },
    { label: 'Ter', value: 320, prev: 260 },
    { label: 'Qua', value: 260, prev: 290 },
    { label: 'Qui', value: 390, prev: 310 },
    { label: 'Sex', value: 340, prev: 280 },
    { label: 'Sáb', value: 210, prev: 170 },
    { label: 'Dom', value: 130, prev: 120 }
  ];
  const maxValue = 400;
  const chartBars = $('#chartBars');
  const chartXAxis = $('#chartXAxis');
  const compareToggle = $('#compareToggle');
  const compareLegend = $('#compareLegend');
  const chartTotal = $('#chartTotal');
  const barChart = $('#barChart');

  function renderChart() {
    if (!chartBars || !chartXAxis) return;
    chartBars.innerHTML = '';
    chartXAxis.innerHTML = '';
    let total = 0;

    chartData.forEach((d) => {
      total += d.value;
      const group = document.createElement('div');
      group.className = 'bar-group';

      const prev = document.createElement('div');
      prev.className = 'bar bar-previous';
      prev.style.height = Math.max(2, (d.prev / maxValue) * 100) + '%';
      prev.innerHTML = `<span class="bar-tooltip">${d.prev}</span>`;

      const curr = document.createElement('div');
      curr.className = 'bar bar-current';
      curr.style.height = '0%';
      curr.innerHTML = `<span class="bar-tooltip">${d.value}</span>`;

      group.appendChild(prev);
      group.appendChild(curr);
      chartBars.appendChild(group);

      const label = document.createElement('span');
      label.textContent = d.label;
      chartXAxis.appendChild(label);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curr.style.height = Math.max(2, (d.value / maxValue) * 100) + '%';
        });
      });
    });

    if (chartTotal) chartTotal.textContent = total.toLocaleString('pt-BR');
  }

  compareToggle?.addEventListener('click', () => {
    const on = compareToggle.classList.toggle('on');
    compareToggle.setAttribute('aria-checked', String(on));
    barChart?.classList.toggle('show-compare', on);
    compareLegend?.classList.toggle('show', on);
  });

  // ---------- Capacity slider ----------
  const capacityRange = $('#capacityRange');
  const capacityFill = $('#capacityFill');
  const capacityValue = $('#capacityValue');
  const capacityRemaining = $('#capacityRemaining');

  function updateCapacity(val) {
    const v = Math.max(0, Math.min(100, Number(val)));
    if (capacityFill) capacityFill.style.width = v + '%';
    if (capacityValue) capacityValue.textContent = String(v);
    if (capacityRemaining) {
      capacityRemaining.textContent = (100 - v) + '%';
      capacityRemaining.style.color = v > 85 ? '#fda4af' : (v > 70 ? '#fde68a' : '#a7f3d0');
    }
  }
  capacityRange?.addEventListener('input', (e) => updateCapacity(e.target.value));

  // ---------- Quick controls ----------
  const controlMeta = {
    api: { label: 'API', on: 'Ativo', off: 'Pausado' },
    backup: { label: 'Backup', on: 'Ativo', off: 'Desligado' },
    security: { label: 'Segurança', on: 'Ativo', off: 'Em revisão' }
  };

  $$('.control-tile[data-control]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.control;
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      const next = !pressed;
      btn.setAttribute('aria-pressed', String(next));
      const state = btn.querySelector('.control-state');
      const meta = controlMeta[key];
      if (state && meta) {
        state.textContent = next ? meta.on : meta.off;
        state.className = 'control-state ' + (next ? 'on' : 'off');
      }
      showToast(meta?.label || 'Controle', next ? `${meta?.label || 'Módulo'} ativado com sucesso.` : `${meta?.label || 'Módulo'} foi desativado.`);
    });
  });  // ---------- Activity feed ----------
  const activityData = [
    { initials: 'LC', avatar: 'av-violet', name: 'Lucas Costa', text: 'criou um novo usuário na equipe.', time: 'há 2 min', tag: 'Usuários', tagClass: 'tag-info', type: 'all' },
    { initials: 'API', avatar: 'av-cyan', name: 'API Gateway', text: 'respondeu normalmente (42ms).', time: 'há 8 min', tag: 'OK', tagClass: 'tag-ok', type: 'all' },
    { initials: 'BK', avatar: 'av-amber', name: 'Backup', text: 'concluiu backup automático com sucesso.', time: 'há 24 min', tag: 'Backup', tagClass: 'tag-ok', type: 'all' },
    { initials: 'AL', avatar: 'av-rose', name: 'Alerta', text: 'fila de e-mails com lentidão detectada.', time: 'há 35 min', tag: 'Alerta', tagClass: 'tag-warn', type: 'alerts' },
    { initials: 'MS', avatar: 'av-green', name: 'Marina Silva', text: 'exportou relatório financeiro mensal.', time: 'há 1 h', tag: 'Relatório', tagClass: 'tag-info', type: 'all' }
  ];

  let currentFeedFilter = 'all';
  const activityList = $('#activityList');

  function renderActivity() {
    if (!activityList) return;
    const items = activityData.filter(item => currentFeedFilter === 'alerts' ? item.type === 'alerts' : true);
    activityList.innerHTML = items.map(item => `
      <article class="activity-item">
        <div class="activity-avatar ${item.avatar}">${escapeHtml(item.initials)}</div>
        <div class="activity-body">
          <p class="activity-text"><strong>${escapeHtml(item.name)}</strong> ${escapeHtml(item.text)}</p>
          <span class="activity-time">${escapeHtml(item.time)}</span>
        </div>
        <span class="activity-tag ${item.tagClass}">${escapeHtml(item.tag)}</span>
      </article>
    `).join('');
  }

  $$('.feed-tab[data-feed]').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.feed-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFeedFilter = tab.dataset.feed || 'all';
      renderActivity();
    });
  });

  // ---------- Feed "player" (auto refresh indicator) ----------
  const playerPlayBtn = $('#playerPlayBtn');
  const playerPlayIcon = $('#playerPlayIcon');
  const playerProgress = $('#playerProgress');
  const playerTime = $('#playerTime');
  let playing = true;
  let progress = 0;
  let timer = null;
  const cycleMs = 6000;
  const tickMs = 100;

  function setPlayIcon(isPlaying) {
    if (!playerPlayIcon) return;
    playerPlayIcon.innerHTML = isPlaying
      ? '<rect x="6" y="4" width="3" height="16" rx="1"></rect><rect x="13" y="4" width="3" height="16" rx="1"></rect>'
      : '<polygon points="7,4 20,12 7,20"></polygon>';
    playerPlayBtn?.setAttribute('aria-label', isPlaying ? 'Pausar rotação do feed' : 'Retomar rotação do feed');
    playerPlayBtn?.setAttribute('aria-pressed', String(isPlaying));
  }

  function tickPlayer() {
    if (!playing) return;
    progress += tickMs;
    const pct = Math.min(100, (progress / cycleMs) * 100);
    if (playerProgress) playerProgress.style.width = pct + '%';
    const remaining = Math.max(0, Math.ceil((cycleMs - progress) / 1000));
    if (playerTime) playerTime.textContent = remaining + 's';

    if (progress >= cycleMs) {
      progress = 0;
      rotateActivity();
    }
  }

  function rotateActivity() {
    // move first item to end to simulate live feed rotation
    const first = activityData.shift();
    if (first) {
      // create a subtle updated timestamp for rotated item
      const rotated = { ...first, time: 'agora' };
      activityData.push(rotated);
      // normalize older timestamps a bit
      activityData.forEach((it, i) => { if (i < activityData.length - 1 && it.time === 'agora') it.time = 'há poucos min'; });
      renderActivity();
    }
  }

  function startPlayer() {
    stopPlayer();
    timer = setInterval(tickPlayer, tickMs);
  }
  function stopPlayer() { if (timer) { clearInterval(timer); timer = null; } }

  playerPlayBtn?.addEventListener('click', () => {
    playing = !playing;
    setPlayIcon(playing);
    if (playing) { startPlayer(); if (playerTime) playerTime.textContent = 'ao vivo'; }
    else { stopPlayer(); if (playerTime) playerTime.textContent = 'pausado'; }
  });

  // ---------- Shortcuts / modules / misc actions ----------
  const shortcutMessages = {
    'add-user': ['Novo usuário', 'Abra o módulo de usuários para cadastrar um novo membro.'],
    'report': ['Relatório', 'Relatórios e exportações estão disponíveis no módulo Relatórios.'],
    'backup': ['Backup', 'Backup manual iniciado (simulação visual).'],
    'security': ['Segurança', 'Verificação de segurança em dia. Nenhum risco crítico.'],
    'billing': ['Cobrança', 'Módulo de cobrança pronto para integração.'],
    'support': ['Suporte', 'Canal de suporte interno disponível para a equipe.']
  };

  $$('.shortcut-item[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = shortcutMessages[btn.dataset.action] || ['Atalho', 'Ação acionada.'];
      showToast(m[0], m[1]);
      pulseCard(btn);
    });
  });

  $$('.module-item[data-module]').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.querySelector('.module-name')?.textContent?.trim() || 'Módulo';
      showToast(name, `Módulo ${name} selecionado (demo visual).`);
      pulseCard(btn);
    });
  });

  function pulseCard(el) {
    el.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(0.96)' },
      { transform: 'scale(1)' }
    ], { duration: 180, easing: 'ease-out' });
  }

  $('#customizeBtn')?.addEventListener('click', () => {
    showToast('Personalizar', 'No produto real, aqui abriria a personalização dos atalhos.');
  });
  $('#viewAllModulesBtn')?.addEventListener('click', () => {
    showToast('Módulos', 'Lista completa de módulos (demo visual).');
  });
  $('#notificationBtn')?.addEventListener('click', () => {
    // go to notifications tab/nav
    const nav = $('.nav-item[data-page="notifications"]');
    nav?.click();
  });
  $('#sidebarMoreBtn')?.addEventListener('click', () => {
    showToast('Conta', 'Opções da conta: perfil, tema e sair (demo).');
  });

  // ---------- Search ----------
  const globalSearch = $('#globalSearch');
  globalSearch?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = globalSearch.value.trim();
      if (!q) return;
      showToast('Busca', `Nenhum backend conectado. Pesquisa simulada para: "${q}".`);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== globalSearch) {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      globalSearch?.focus();
    }
  });

  // ---------- Init ----------
  function init() {
    renderChart();
    renderActivity();
    animateRing(84.3);
    updateCapacity(capacityRange?.value || 72);
    setPlayIcon(true);
    startPlayer();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
