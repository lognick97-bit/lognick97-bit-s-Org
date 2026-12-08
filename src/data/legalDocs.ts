import { LegalDocumentId } from '../types';

export interface LegalDocumentVersion {
  version: string;
  effectiveDate: string;
  status: 'vigente' | 'arquivada';
  requiresNewAcceptance: boolean;
  changeSummary: string;
  sections: {
    heading: string;
    body: string[];
  }[];
}

export interface LegalDocumentDefinition {
  id: LegalDocumentId;
  title: string;
  shortLabel: string;
  currentVersion: string;
  versions: LegalDocumentVersion[];
}

export const CURRENT_TERMS_VERSION = '1.0';
export const CURRENT_PRIVACY_VERSION = '1.0';

export const PENDING_CONTROLLER_ITEMS: string[] = [
  'Razão social / nome completo do controlador responsável pelo Ficha Nerd 42.',
  'CNPJ ou CPF do controlador e endereço físico completo para notificações.',
  'E-mail e canal oficial do Encarregado pelo Tratamento de Dados Pessoais (DPO / LGPD).',
  'Canal oficial de atendimento ao consumidor (SAC) e prazos operacionais de logística/troca.',
  'Definição jurídica sobre idade mínima, verificação etária e supervisão parental (ECA Digital — Lei nº 15.211/2025).',
  'Contrato real com gateway de pagamento, transportadoras e revisão das licenças comerciais das APIs AmiiboAPI, Jikan, AniList e Scryfall.',
];

export const LEGAL_DOCUMENTS: LegalDocumentDefinition[] = [
  {
    id: 'termos_uso',
    title: 'Termos de Uso — Ficha Nerd 42',
    shortLabel: 'Termos de Uso',
    currentVersion: CURRENT_TERMS_VERSION,
    versions: [
      {
        version: '1.0',
        effectiveDate: '07/12/2026',
        status: 'vigente',
        requiresNewAcceptance: true,
        changeSummary:
          'Versão 1.0 (Minuta): inclui regras de conta Firebase, separação de funcionalidades demonstrativas no marketplace, proteção infantojuvenil, moderação comunitária e direitos autorais.',
        sections: [
          {
            heading: '1. Natureza do Documento e Identificação do Controlador',
            body: [
              'AVISO IMPORTANTE: Este texto é uma minuta de desenvolvimento preparada para revisão obrigatória por advogado brasileiro antes do lançamento comercial.',
              'Controlador / Responsável: [A definir pelo controlador antes do lançamento — Razão Social, CNPJ e endereço físico].',
              'Canal de contato e suporte: [A definir pelo controlador antes do lançamento — e-mail oficial de atendimento].',
            ],
          },
          {
            heading: '2. Objeto da Plataforma',
            body: [
              'O Ficha Nerd 42 — Coleções, Fandoms & Bazar reúne ferramentas sociais (Feed, Lives & Reels demonstrativos, Fandoms), organização de coleções (BoxNerd e Wishlist) e ambiente de vitrine/bazar.',
              'As etapas de pagamento (Pix, Cartão de Crédito, Boleto), despacho de frete e estorno exibidas nesta versão operam em MODO DEMONSTRATIVO sem integração financeira ou logística real até que um provedor verificado seja contratado.',
            ],
          },
          {
            heading: '3. Cadastro, Conta e Segurança',
            body: [
              'O acesso autenticado utiliza Firebase Authentication (e-mail/senha ou Google quando habilitado). A pessoa usuária é responsável por manter a confidencialidade de suas credenciais e fornecer dados verdadeiros.',
              'Senhas nunca são armazenadas em texto puro no banco de dados ou no navegador.',
            ],
          },
          {
            heading: '4. Conteúdo Gerado por Usuários e Propriedade Intelectual',
            body: [
              'As imagens e informações de catálogos externos (AmiiboAPI, Jikan, AniList, Scryfall) pertencem a seus respectivos titulares e APIs; o Ficha Nerd 42 não declara afiliação oficial com nenhuma franquia ou marca.',
              'Publicações, fotos, vídeos e anúncios enviados por usuários são de responsabilidade de quem os publica e podem ser denunciados e removidos mediante análise de moderação.',
            ],
          },
          {
            heading: '5. Faixa Etária e Proteção de Crianças e Adolescentes',
            body: [
              'O ambiente comunitário e de colecionismo pode atrair adolescentes e adultos. Contas com indícios de abuso, exposição indevida de menores ou risco infantojuvenil estão sujeitas a bloqueio imediato e revisão em consonância com a legislação brasileira aplicável (incluindo o ECA e o ECA Digital — Lei nº 15.211/2025, sujeito a validação jurídica).',
            ],
          },
          {
            heading: '6. Alterações nos Termos e Versionamento',
            body: [
              'Mudanças materiais nestes Termos serão publicadas com nova versão, data de vigência, resumo das alterações e solicitação de novo aceite explícito quando exigido.',
            ],
          },
        ],
      },
      {
        version: '0.9',
        effectiveDate: '01/12/2026',
        status: 'arquivada',
        requiresNewAcceptance: false,
        changeSummary:
          'Minuta preliminar interna anterior à inclusão das regras de conta por e-mail/senha, moderação comunitária e esclarecimento do modo demonstrativo do marketplace.',
        sections: [
          {
            heading: 'Versão Arquivada 0.9 (Histórico)',
            body: [
              'Minuta inicial de protótipo cobrindo apenas navegação comunitária, BoxNerd local e vitrine experimental sem módulo dedicado de configurações de conta ou protocolo LGPD.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'politica_privacidade',
    title: 'Política de Privacidade (LGPD) — Ficha Nerd 42',
    shortLabel: 'Privacidade (LGPD)',
    currentVersion: CURRENT_PRIVACY_VERSION,
    versions: [
      {
        version: '1.0',
        effectiveDate: '07/12/2026',
        status: 'vigente',
        requiresNewAcceptance: false,
        changeSummary:
          'Versão 1.0 (Minuta): detalha dados tratados no Firebase Auth, Firestore e armazenamento local, bases legais em tese, prazos/retenções e direitos previstos na LGPD.',
        sections: [
          {
            heading: '1. Aviso de Minuta e Dados do Controlador',
            body: [
              'AVISO IMPORTANTE: Minuta de desenvolvimento sujeita à revisão jurídica (Lei nº 13.709/2018 — LGPD) para refletir fornecedores, prazos e bases legais definitivas do operador real.',
              'Controlador e Encarregado (DPO): [A definir pelo controlador antes do lançamento].',
            ],
          },
          {
            heading: '2. Dados Tratados e Separação de Escopo',
            body: [
              'Dados de Autenticação (Firebase Authentication): UID, e-mail, status de verificação de e-mail e provedor de login. As credenciais de senha ficam sob custódia exclusiva do Firebase Authentication.',
              'Dados Privados da Conta (Firestore — user_accounts): endereço de e-mail, preferências de marketing (opcional e desligado por padrão), versão de aceite dos Termos e status da conta. Protegidos por regras de acesso restritas ao titular.',
              'Dados de Perfil e Experiência Local (localStorage — chave ficha_nerd_colecoes_v1): nome de exibição, @usuário, bio, coleções, BoxNerd, curtidas, notificações e rascunhos locais.',
              'Registros de Aceite, Privacidade e Moderação (Firestore): histórico versionado de aceites (legal_acceptances), protocolos LGPD (privacy_requests) e denúncias (moderation_reports).',
            ],
          },
          {
            heading: '3. Finalidades e Bases Legais (Para Validação Jurídica)',
            body: [
              'Execução de contrato / procedimentos preliminares: autenticação, manutenção da conta, organização de coleções e registro de pedidos demonstrativos.',
              'Cumprimento de obrigação legal/regulatória e exercício regular de direitos: guarda de registros de aceites de termos, trilha de auditoria e obrigações fiscais/consumeristas quando houver operação comercial real.',
              'Consentimento específico: comunicações promocionais/marketing são estritamente opcionais, vêm desmarcadas por padrão e podem ser revogadas a qualquer momento em Configurações da Conta > Preferências.',
            ],
          },
          {
            heading: '4. Compartilhamento e Fornecedores Técnicos',
            body: [
              'Infraestrutura Google Firebase (Authentication e Cloud Firestore) para autenticação e persistência em nuvem quando conectado.',
              'Consultas de leitura pública a APIs de catálogo geek (AmiiboAPI, Jikan, AniList, Scryfall) sem envio de dados pessoais identificáveis da conta.',
            ],
          },
          {
            heading: '5. Direitos do Titular e Encerramento de Conta',
            body: [
              'Em Configurações da Conta > Privacidade e dados, você pode exportar seus dados em JSON e registrar solicitações de acesso, correção, informação sobre tratamento, oposição a marketing ou exclusão com geração de protocolo e acompanhamento de status.',
              'A exclusão da conta remove a credencial do Firebase Authentication e dados locais mediante reautenticação, mas registros necessários ao cumprimento de obrigação legal, defesa de direitos, prevenção a fraudes, dados anonimizados e cópias em backup de fornecedores seguem prazos técnicos e legais próprios.',
            ],
          },
        ],
      },
      {
        version: '0.9',
        effectiveDate: '01/12/2026',
        status: 'arquivada',
        requiresNewAcceptance: false,
        changeSummary:
          'Rascunho inicial sem detalhamento da separação entre perfil público, conta privada e solicitações com protocolo LGPD.',
        sections: [
          {
            heading: 'Versão Arquivada 0.9 (Histórico)',
            body: [
              'Texto preliminar de prototipagem antes da criação das coleções protegidas user_accounts, legal_acceptances e privacy_requests.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'politica_cookies',
    title: 'Política de Cookies e Armazenamento Local',
    shortLabel: 'Cookies & Local',
    currentVersion: '1.0',
    versions: [
      {
        version: '1.0',
        effectiveDate: '07/12/2026',
        status: 'vigente',
        requiresNewAcceptance: false,
        changeSummary:
          'Versão 1.0 (Minuta): descreve o uso real de localStorage do navegador e tokens de sessão gerenciados pelo Firebase Authentication.',
        sections: [
          {
            heading: '1. Tecnologias Efetivamente Utilizadas',
            body: [
              'Armazenamento Local (localStorage): a chave "ficha_nerd_colecoes_v1" guarda preferências de exibição, BoxNerd, coleções, wishlist, histórico de atividades e rascunhos locais no seu navegador. Nenhuma senha ou segredo privado é gravado ali.',
              'Sessão de Autenticação (Firebase Auth / IndexedDB): mantém sua sessão autenticada de forma segura entre recarregamentos até você encerrar a sessão.',
              'Espaços publicitários marcados como demonstrativos/AdSense não realizam rastreamento comercial ativo nesta versão de desenvolvimento sem consentimento prévio e configuração de produção.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'politica_compras',
    title: 'Política de Compras, Entregas, Cancelamentos e Reembolsos',
    shortLabel: 'Compras & CDC',
    currentVersion: '1.0',
    versions: [
      {
        version: '1.0',
        effectiveDate: '07/12/2026',
        status: 'vigente',
        requiresNewAcceptance: true,
        changeSummary:
          'Versão 1.0 (Minuta): explicita o status demonstrativo atual e estrutura as informações pré-contratuais exigidas pelo Decreto nº 7.962/2013 e CDC.',
        sections: [
          {
            heading: '1. Aviso Crítico: Ambiente Atual em Modo Demonstrativo',
            body: [
              'Nesta versão do projeto, o carrinho, as opções Pix / Cartão / Boleto, os códigos de rastreio e os botões de estorno são DEMONSTRATIVOS. Nenhuma cobrança financeira, pagamento, contratação de transportadora ou devolução bancária real ocorre sem integração server-side autenticada com provedor de pagamento.',
            ],
          },
          {
            heading: '2. Diretrizes Pré-Contratuais para Operação Comercial Real',
            body: [
              'Identificação completa do vendedor/fornecedor, CNPJ, endereço físico e canal de atendimento: [A definir antes da abertura comercial].',
              'Direito de arrependimento (art. 49 do CDC): compras realizadas fora do estabelecimento comercial estarão sujeitas ao prazo legal de 7 (sete) dias corridos a contar do recebimento quando houver vendas reais.',
              'Validação de preços, cupons, descontos, estoque e frete: antes da operação comercial, todos os totais devem ser recalculados e confirmados no servidor por webhook verificado do gateway de pagamento.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'regras_comunidade',
    title: 'Regras da Comunidade, Moderação e Proteção Infantojuvenil',
    shortLabel: 'Regras & Segurança',
    currentVersion: '1.0',
    versions: [
      {
        version: '1.0',
        effectiveDate: '07/12/2026',
        status: 'vigente',
        requiresNewAcceptance: false,
        changeSummary:
          'Versão 1.0 (Minuta): estabelece regras de convivência, fluxo de denúncia/bloqueio e proteção para crianças e adolescentes.',
        sections: [
          {
            heading: '1. Condutas Proibidas no Feed, Grupos, Lives e Mensagens',
            body: [
              'É proibido publicar discurso de ódio, assédio, doxxing, golpes financeiros, falsificação de produtos anunciados como oficiais, conteúdo sexualmente explícito ou qualquer risco à segurança de crianças e adolescentes.',
              'Grupos de Fandom são espaços comunitários e não devem ser usados para cobranças diretas fora dos fluxos apropriados.',
            ],
          },
          {
            heading: '2. Denúncia, Bloqueio e Recurso',
            body: [
              'Qualquer usuário autenticado pode denunciar publicações, perfis ou postagens de grupo utilizando o botão de denúncia (bandeira) e bloquear contas abusivas para ocultar imediatamente seu conteúdo na sessão.',
              'Denúncias ficam registradas com protocolo para fila de moderação e revisão.',
            ],
          },
          {
            heading: '3. Proteção de Crianças e Adolescentes',
            body: [
              'O projeto prevê visibilidade configurável do perfil ("Público" ou "Amigos"), canais de denúncia específicos para proteção de menores e revisão jurídica obrigatória dos mecanismos de faixa etária e supervisão parental conforme o ECA e o ECA Digital (Lei nº 15.211/2025).',
            ],
          },
        ],
      },
    ],
  },
];

export function getLegalDocument(id: LegalDocumentId): LegalDocumentDefinition {
  return (
    LEGAL_DOCUMENTS.find((doc) => doc.id === id) || LEGAL_DOCUMENTS[0]
  );
}
