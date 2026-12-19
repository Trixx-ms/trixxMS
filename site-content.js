// Shared site content/config (used by index + admin)
(function () {
  const SITE_CONTENT_KEY = 'site_demo_content_v1';

  function uid() {
    return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  const CARD_STYLE_DEFAULTS = {
    backgroundStart: '#182742',
    backgroundEnd: '#121d31',
    borderColor: '#2a3c58',
    statusColor: '#86efac',
    statusBackground: '#1b3a31',
    statusBorderColor: '#2f6b50',
    statusDotColor: '#22c55e',
    titleColor: '#ffffff',
    textColor: '#a9b8cc',
    checkColor: '#7fb0ff',
    checkBackground: '#203457',
    checkTextColor: '#dbe6f5',
    footerColor: '#a9b8cc',
    avatarBorderColor: '#121d31'
  };

  const DEFAULT_SITE_CONTENT = {
    meta: { title: 'Minha Empresa - Serviços Profissionais' },
    brand: {
      name: 'Minha Empresa',
      tagline: 'Soluções simples para o seu dia a dia',
      searchPlaceholder: '',
      logoUrl: ''
    },
    hero: {
      eyebrow: 'Qualidade e confiança',
      titlePrefix: 'Serviços feitos para ',
      highlight: 'você',
      subtitle: 'Oferecemos soluções profissionais com atendimento rápido, transparente e personalizado. Conte com a gente para tirar seu projeto do papel.',
      primaryButton: 'Solicitar serviço',
      primaryButtonUrl: '#solicitar',
      secondaryButton: 'Ver serviços',
      secondaryButtonUrl: '#servicos',
      backgroundImage: '',
      card: {
        status: 'Atendimento ativo',
        statusIcon: '',
        title: 'Seu projeto em boas mãos',
        text: 'Do primeiro contato à entrega, acompanhamos cada etapa com cuidado e transparência.',
        footer: 'Clientes satisfeitos',
        style: { ...CARD_STYLE_DEFAULTS }
      },
      cardChecklist: [
        { id: uid(), icon: '✓', iconImage: '', text: 'Orçamento sem compromisso' },
        { id: uid(), icon: '✓', iconImage: '', text: 'Comunicação clara' },
        { id: uid(), icon: '✓', iconImage: '', text: 'Entrega no prazo' }
      ],
      cardAvatars: [
        { id: uid(), initial: 'A', color: '#3b82f6', image: '' },
        { id: uid(), initial: 'B', color: '#10b981', image: '' },
        { id: uid(), initial: 'C', color: '#f59e0b', image: '' }
      ],
      stats: [
        { id: uid(), number: '100+', label: 'Clientes atendidos' },
        { id: uid(), number: '24h', label: 'Tempo de resposta' },
        { id: uid(), number: '5★', label: 'Avaliação média' }
      ]
    },
    features: [
      { id: uid(), icon: '⚡', title: 'Agilidade', description: 'Resposta rápida e processos simples para você não perder tempo.' },
      { id: uid(), icon: '🛡️', title: 'Confiança', description: 'Transparência em cada etapa, do orçamento à entrega final.' },
      { id: uid(), icon: '🎯', title: 'Personalizado', description: 'Soluções pensadas para a sua necessidade real.' },
      { id: uid(), icon: '💬', title: 'Suporte', description: 'Acompanhamento próximo para tirar dúvidas quando você precisar.' }
    ],
    servicesSection: {
      title: 'Nossos serviços',
      subtitle: 'Escolha o serviço ideal para sua necessidade'
    },
    requestSection: {
      title: 'Solicite um serviço',
      subtitle: 'Preencha as informações abaixo e nossa equipe retornará o mais rápido possível.',
      button: 'Enviar solicitação'
    },
    requestFields: [
      { id: uid(), key: 'name', label: 'Nome completo', type: 'text', placeholder: 'Seu nome', required: true, enabled: true },
      { id: uid(), key: 'phone', label: 'WhatsApp / Telefone', type: 'tel', placeholder: '(00) 00000-0000', required: true, enabled: true },
      { id: uid(), key: 'email', label: 'E-mail', type: 'email', placeholder: 'voce@exemplo.com', required: false, enabled: true },
      { id: uid(), key: 'service', label: 'Serviço desejado', type: 'service', placeholder: '', required: true, enabled: true },
      { id: uid(), key: 'details', label: 'Descrição / detalhes', type: 'textarea', placeholder: 'Descreva o que você precisa, prazos, referências, etc.', required: true, enabled: true },
      { id: uid(), key: 'deadline', label: 'Prazo desejado', type: 'text', placeholder: 'Ex: até sexta-feira / urgente / sem prazo', required: false, enabled: true }
    ],
    adminOrderColumns: [
      { id: uid(), key: 'id', label: 'Pedido' },
      { id: uid(), key: 'name', label: 'Cliente' },
      { id: uid(), key: 'service', label: 'Serviço' },
      { id: uid(), key: 'createdAt', label: 'Data' },
      { id: uid(), key: 'status', label: 'Status' }
    ],
    contact: {
      title: 'Fale conosco',
      subtitle: 'Estamos prontos para ajudar.',
      channels: [
        { id: uid(), network: 'whatsapp', icon: '📱', label: 'WhatsApp', value: '(00) 00000-0000' },
        { id: uid(), network: 'email', icon: '✉️', label: 'E-mail', value: 'contato@suaempresa.com' },
        { id: uid(), network: 'hours', icon: '🕒', label: 'Horário', value: 'Seg a Sex, 9h às 18h' }
      ],
      ctaTitle: 'Pronto para começar?',
      ctaText: 'Faça sua solicitação em poucos minutos e receba um retorno da nossa equipe.',
      ctaButton: 'Solicitar serviço'
    },
    socialLinks: [
      { id: uid(), network: 'instagram', icon: '📸', label: 'Instagram', url: 'https://instagram.com/' },
      { id: uid(), network: 'facebook', icon: '📘', label: 'Facebook', url: 'https://facebook.com/' },
      { id: uid(), network: 'whatsapp', icon: '💬', label: 'WhatsApp', url: 'https://wa.me/5500000000000' }
    ],
    marketplace: {
      enabled: true,
      title: 'Marketplace',
      subtitle: 'Encontre o que você precisa',
      description: 'Escolha um produto, adicione ao carrinho e finalize seu pedido.',
      bannerImage: '',
      currency: 'R$',
      whatsapp: '',
      categories: ['Todos', 'Serviços', 'Digitais']
    },
    products: [
      { id: uid(), name: 'Plano Básico', price: 'R$ 49,90', description: 'Serviço inicial', icon: '📦', image: '', category: 'Serviços', stock: '', sku: '', active: true },
      { id: uid(), name: 'Plano Premium', price: 'R$ 99,90', description: 'Serviço completo', icon: '✨', image: '', category: 'Serviços', stock: '', sku: '', active: true }
    ],
    reviews: [
      { id: uid(), productId: 'products_1', userName: 'Cliente satisfeito', rating: 5, text: 'Ótimo serviço, entrega rápida!' },
      { id: uid(), productId: 'products_2', userName: 'Maria S.', rating: 4, text: 'Bom custo-benefício' }
    ],
    visibility: {
      heroCard: true,
      stats: true,
      features: true,
      contactCta: true,
      social: true,
      footerLinks: true,
      products: true
    },
    footer: {
      copyright: '© 2026 Minha Empresa. Todos os direitos reservados.',
      note: 'Feito com dedicação.',
      links: [
        { id: uid(), label: 'Início', url: '#inicio' },
        { id: uid(), label: 'Serviços', url: '#servicos' },
        { id: uid(), label: 'Contato', url: '#contato' }
      ]
    },
    theme: {
      accent: '#2563eb',
      background: '#0f172a'
    },
    // Custom tabs created by admin (content tabs)
    customTabs: [
      // { id: 'tab_xxx', label: 'Sobre', content: 'Texto da aba...', backgroundImage: '' }
    ]
  };

  function deepMerge(defaults, overrides) {
    if (Array.isArray(defaults)) {
      return Array.isArray(overrides) ? overrides : defaults.slice();
    }
    if (defaults && typeof defaults === 'object') {
      const out = { ...defaults };
      if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return out;
      for (const key of Object.keys(defaults)) {
        out[key] = key in overrides ? deepMerge(defaults[key], overrides[key]) : defaults[key];
      }
      for (const key of Object.keys(overrides)) {
        if (!(key in out)) out[key] = overrides[key];
      }
      return out;
    }
    return (overrides === undefined || overrides === null) ? defaults : overrides;
  }

  function loadSiteContent() {
    try {
      const raw = localStorage.getItem(SITE_CONTENT_KEY);
      if (!raw) return deepMerge(DEFAULT_SITE_CONTENT, null);
      return deepMerge(DEFAULT_SITE_CONTENT, JSON.parse(raw));
    } catch (e) {
      return deepMerge(DEFAULT_SITE_CONTENT, null);
    }
  }

  function saveSiteContent(content) {
    localStorage.setItem(SITE_CONTENT_KEY, JSON.stringify(content));
  }

  function resetSiteContent() {
    localStorage.removeItem(SITE_CONTENT_KEY);
    return deepMerge(DEFAULT_SITE_CONTENT, null);
  }

  window.SITE_CONTENT_KEY = SITE_CONTENT_KEY;
  window.DEFAULT_SITE_CONTENT = DEFAULT_SITE_CONTENT;
  window.CARD_STYLE_DEFAULTS = CARD_STYLE_DEFAULTS;
  window.loadSiteContent = loadSiteContent;
  window.saveSiteContent = saveSiteContent;
  window.resetSiteContent = resetSiteContent;
  window.mergeSiteContent = function (overrides) { return deepMerge(DEFAULT_SITE_CONTENT, overrides || {}); };
})();
