// Shared site content/config (used by index + admin)
(function () {
  const SITE_CONTENT_KEY = 'site_demo_content_v1';

  function uid() {
    return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  const CARD_STYLE_DEFAULTS = {
    backgroundStart: '#2a1a52',
    backgroundEnd: '#1a1238',
    borderColor: '#5b4a8a',
    borderWidth: 1,
    borderRadius: 22,
    statusColor: '#86efac',
    statusBackground: '#2a1f52',
    statusBorderColor: '#6d5bd6',
    statusDotColor: '#22c55e',
    titleColor: '#ffffff',
    textColor: '#a9b8cc',
    checkColor: '#c4b5fd',
    checkBackground: '#35245f',
    checkTextColor: '#dbe6f5',
    footerColor: '#a9b8cc',
    avatarBorderColor: '#121d31'
  };

  const DEFAULT_SITE_CONTENT = {
    meta: { title: 'Minha Empresa - Servicos Profissionais' },
    intro: {
      enabled: true,
      videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      loadingText: 'Carregando experiencia...'
    },
    brand: {
      name: 'Minha Empresa',
      tagline: 'Solucoes simples para o seu dia a dia',
      searchPlaceholder: '',
      logoUrl: ''
    },
    hero: {
      eyebrow: 'Qualidade e confianca',
      titlePrefix: 'Servicos feitos para ',
      highlight: 'voce',
      subtitle: 'Oferecemos solucoes profissionais com atendimento rapido, transparente e personalizado. Conte com a gente para tirar seu projeto do papel.',
      primaryButton: 'Ver conteudo',
      primaryButtonUrl: '#catalogo',
      secondaryButton: 'Abrir carrinho',
      secondaryAction: 'cart',
      secondaryButtonUrl: '#catalogo',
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
        { id: uid(), icon: '✓', iconImage: '', text: 'Comunicacao clara' },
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
        { id: uid(), number: '5★', label: 'Avaliacao media' }
      ]
    },
    features: [
      { id: uid(), icon: '⚡', title: 'Agilidade', text: 'Resposta rapida e processos simples para voce nao perder tempo.' },
      { id: uid(), icon: '🤝', title: 'Confianca', text: 'Transparencia em cada etapa, do orcamento a entrega final.' },
      { id: uid(), icon: '🎯', title: 'Personalizado', text: 'Solucoes pensadas para a sua necessidade real.' },
      { id: uid(), icon: '💬', title: 'Suporte', text: 'Acompanhamento proximo para tirar duvidas quando voce precisar.' }
    ],
    featuresSection: {
      eyebrow: 'Por que nos escolher',
      title: 'Atendimento que faz a diferenca',
      subtitle: 'Trabalhamos com foco em qualidade, prazo e confianca.'
    },
    servicesSection: {
      eyebrow: 'Catalogo',
      title: 'Nossos servicos',
      subtitle: 'Escolha o servico ideal para sua necessidade'
    },
    requestSection: {
      title: 'Solicite um servico',
      subtitle: 'Preencha as informações abaixo e nossa equipe retornará o mais rapido possível.',
      button: 'Enviar solicitacao'
    },
    requestFields: [
      { id: uid(), key: 'name', label: 'Nome completo', type: 'text', placeholder: 'Seu nome', required: true, enabled: true },
      { id: uid(), key: 'phone', label: 'WhatsApp / Telefone', type: 'tel', placeholder: '(00) 00000-0000', required: true, enabled: true },
      { id: uid(), key: 'email', label: 'E-mail', type: 'email', placeholder: 'voce@exemplo.com', required: false, enabled: true },
      { id: uid(), key: 'service', label: 'Servico desejado', type: 'service', placeholder: '', required: true, enabled: true },
      { id: uid(), key: 'details', label: 'Descricao / detalhes', type: 'textarea', placeholder: 'Descreva o que voce precisa, prazos, referências, etc.', required: true, enabled: true },
      { id: uid(), key: 'deadline', label: 'Prazo desejado', type: 'text', placeholder: 'Ex: ate sexta-feira / urgente / sem prazo', required: false, enabled: true }
    ],
    adminOrderColumns: [
      { id: uid(), key: 'id', label: 'Pedido' },
      { id: uid(), key: 'name', label: 'Cliente' },
      { id: uid(), key: 'service', label: 'Servico' },
      { id: uid(), key: 'createdAt', label: 'Data' },
      { id: uid(), key: 'status', label: 'Status' }
    ],
    contact: {
      title: 'Fale conosco',
      subtitle: 'Estamos prontos para ajudar.',
      channels: [
        { id: uid(), network: 'whatsapp', icon: '📱', label: 'WhatsApp', value: '(00) 00000-0000' },
        { id: uid(), network: 'email', icon: '✉️', label: 'E-mail', value: 'contato@suaempresa.com' },
        { id: uid(), network: 'hours', icon: '🕒', label: 'Horario', value: 'Seg a Sex, 9h às 18h' }
      ],
      ctaTitle: 'Pronto para começar?',
      ctaText: 'Faça sua solicitacao em poucos minutos e receba um retorno da nossa equipe.',
      ctaButton: 'Solicitar servico'
    },
    socialLinks: [
      { id: uid(), network: 'instagram', icon: '📸', label: 'Instagram', url: 'https://instagram.com/' },
      { id: uid(), network: 'facebook', icon: '📘', label: 'Facebook', url: 'https://facebook.com/' },
      { id: uid(), network: 'whatsapp', icon: '💬', label: 'WhatsApp', url: 'https://wa.me/5500000000000' }
    ],
    reviews: [
      { id: uid(), userName: 'Cliente satisfeito', rating: 5, text: 'Ótimo servico, entrega rápida!' },
      { id: uid(), userName: 'Maria S.', rating: 4, text: 'Bom custo-benefício' }
    ],
    visibility: {
      heroCard: true,
      stats: true,
      features: true,
      contactCta: true,
      social: true,
      footerLinks: true
    },
    footer: {
      copyright: '© 2026 Minha Empresa. Todos os direitos reservados.',
      note: 'Feito com dedicacao.',
      links: [
        { id: uid(), label: 'Início', url: '#inicio' },
        { id: uid(), label: 'Inicio', url: '#inicio' },
        { id: uid(), label: 'Carrinho', url: '#' }
      ]
    },
    theme: {
      accent: '#7c6cf6',
      background: '#1a1035'
    },
    profilePage: {
      eyebrow: 'Área do cliente',
      title: 'Meu perfil',
      subtitle: 'Entre com seus dados para acessar sua conta e acompanhar seus pedidos.',
      loginTabLabel: 'Entrar',
      registerTabLabel: 'Editar perfil',
      noteTitle: 'Entrar no perfil',
      noteText: 'Digite seu nome, RA e dígito. Se ainda não existir, sua conta será criada automaticamente.',
      loginButton: 'Entrar',
      loginBackButton: 'Criar perfil',
      saveButton: 'Salvar perfil',
      useCheckoutButton: 'Usar no carrinho',
      clearButton: 'Limpar dados',
      addCustomFieldButton: '+ Adicionar campo',
      summaryEyebrow: 'Resumo',
      summaryTitleFallback: 'Seu perfil',
      summaryEmptyText: 'Preencha os dados que você quiser usar na compra.',
      summaryReadyText: 'Perfil pronto para usar no checkout.',
      summaryTip: '',
      identificationTitle: 'Identificação',
      identificationDesc: 'Dados básicos para identificar seu perfil.',
      contactTitle: 'Contato',
      contactDesc: 'Opcional. Use só se quiser facilitar o contato.',
      purchaseTitle: 'Dados para compra',
      purchaseDesc: 'Opcional. Preencha só se for útil para sua compra.',
      customTitle: 'Campos personalizados',
      customDesc: 'Opcional. Adicione só o que você precisar.',
      showLoginTab: true,
      showRegisterTab: false,
      showNote: true,
      showSummary: false,
      showUseCheckoutButton: true,
      showClearButton: true,
      showCustomFields: false,
      showIdentificationSection: true,
      showContactSection: false,
      showPurchaseSection: false,
      customFields: [],
      seriesOptions: [
        { id: '1_ano', label: '1º ano' },
        { id: '2_ano', label: '2º ano' },
        { id: '3_ano', label: '3º ano' }
      ],
      fields: {
        name: { label: 'Nome', placeholder: 'Seu nome', required: false, visible: true },
        ra: { label: 'RA', placeholder: 'Ex.: 123456', required: true, visible: true },
        digit: { label: 'Dígito', placeholder: 'Ex.: 7', required: true, visible: true },
        serie: { label: 'Série', placeholder: 'Selecione sua série', required: true, visible: true },
        email: { label: 'E-mail', placeholder: 'seuemail@exemplo.com', required: false, visible: false },
        whatsapp: { label: 'WhatsApp / Telefone', placeholder: '(00) 00000-0000', required: false, visible: false },
        document: { label: 'CPF / Documento', placeholder: '000.000.000-00', required: false, visible: false },
        cep: { label: 'CEP', placeholder: '00000-000', required: false, visible: false },
        address: { label: 'Endereço de entrega', placeholder: 'Rua, número, bairro, complemento, cidade/UF', required: false, visible: false }
      },
      login: {
        raLabel: 'RA',
        raPlaceholder: 'Ex.: 123456',
        digitLabel: 'Dígito',
        digitPlaceholder: 'Ex.: 7'
      }
    },    checkout: {
      requireName: true,
      askContact: false,
      requireContact: false,
      nameLabel: 'Nome',
      contactLabel: 'WhatsApp / contato',
      namePlaceholder: 'Seu nome',
      contactPlaceholder: '(00) 00000-0000'
    },
    coupons: [
      // { id: uid(), code: 'DESCONTO10', type: 'percent', value: 10, minSubtotal: 0, active: true }
    ],
    // Fixed site tabs (can be renamed/reordered/enabled)
    siteTabs: [
      { id: 'inicio', label: 'Inicio', enabled: true },
      { id: 'perfil', label: 'Meu perfil', enabled: true }
    ],
    // Custom tabs created by admin (content tabs)
    customTabs: [
      // { id: 'tab_xxx', label: 'Sobre', content: 'Texto da aba...', backgroundImage: '' }
    ],
    // Itens compráveis exibidos em abas específicas (bloco "store")
    storeItems: [
      // { id, name, price, description, image, tabId, active }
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
