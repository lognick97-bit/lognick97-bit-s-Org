# Ficha Nerd 42 — Coleções, Fandoms & Bazar

Aplicação web social + marketplace nichada para colecionismo geek (**Feed**, **Lives & Reels**, **BoxNerd de 16 espaços**, **Wishlist & Coleções**, **Grupos de Fandom**, **Lojas & Brechó** e **Carrinho**), construída em React + TypeScript + Vite e conectada ao **Firebase (Authentication + Cloud Firestore)**.

---

## 1. Banco de Dados & Infraestrutura (Firebase)

> **Importante:** Este projeto **não utiliza Supabase**. Toda a persistência em nuvem e autenticação usam **Google Firebase**.

Os identificadores oficiais configurados em `firebase-applet-config.json` são:

| Parâmetro | Valor |
| --- | --- |
| **Provedor** | Firebase Authentication + Cloud Firestore (Enterprise) |
| **Project ID** | `gen-lang-client-0632338475` |
| **Firestore Database ID** | `ai-studio-colees-bbd7608d-7220-4127-91a2-9d4aefd2b58f` |
| **Auth Domain** | `gen-lang-client-0632338475.firebaseapp.com` |

> **Atenção crítica ao inicializar o Firestore:** Nunca use o banco `(default)`. Sempre passe o `firestoreDatabaseId` explicitamente:
>
> ```ts
> import { initializeApp } from 'firebase/app';
> import { getAuth } from 'firebase/auth';
> import { getFirestore } from 'firebase/firestore';
> import firebaseConfig from './firebase-applet-config.json';
>
> const app = initializeApp(firebaseConfig);
> export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
> export const auth = getAuth(app);
> ```

---

## 2. Como Conectar Outro App (Ex.: Painel Estilo "Meta Business")

Se você for criar um **segundo aplicativo separado** (por exemplo, um painel administrativo estilo *Meta Business* para planilhas de anúncios, ganhos, vendas e rendimentos do site):

1. **Use o mesmo projeto e o mesmo banco de dados:**
   - Copie `firebase-applet-config.json` (ou crie um novo Web App dentro do mesmo projeto `gen-lang-client-0632338475`) e conecte ao mesmo `firestoreDatabaseId`:
     `ai-studio-colees-bbd7608d-7220-4127-91a2-9d4aefd2b58f`.
   - Não crie um projeto separado nem outro banco (como Supabase) se quiser ler os mesmos pedidos, produtos, lojas e transações em tempo real.
2. **Autenticação do Administrador:**
   - As regras em `firestore.rules` definem `isAdmin()` como conta com `email_verified == true` e (`request.auth.token.email == 'lognick97@gmail.com'` ou UID listado em `/admins/{uid}`).
   - Ao entrar com essa conta verificada no painel externo, o app já terá permissão de leitura (`get` e `list`) em `marketplace_orders`, `payment_transactions`, `marketplace_products`, `seller_stores`, `store_coupons`, `moderation_reports` e `privacy_requests`.
3. **Domínio autorizado:**
   - Se hospedar o segundo painel em outra URL/domínio, adicione o domínio em **Firebase Console → Authentication → Settings → Authorized domains** para o login funcionar.
4. **Novas coleções de Anúncios / Rendimentos:**
   - Caso crie coleções exclusivas para métricas de anúncios próprios, repasses ou planilhas financeiras (ex.: `ad_campaigns`, `ad_metrics`, `revenue_entries`), documente-as em `firebase-blueprint.json`, adicione os blocos em `firestore.rules` restritos a `isAdmin()`, valide com `npx eslint firestore.rules` e reimplante as regras.

---

## 3. Stack & Estrutura de Pastas

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion.
- **Backend-as-a-Service:** Firebase Auth (`signInWithPopup` Google + E-mail/Senha com verificação de e-mail) e Cloud Firestore.
- **Fallback local:** Visitantes não autenticados operam com estado local (`localStorage`), migrando/sincronizando após login com e-mail verificado.

### Mapa de Arquivos

```text
├── index.html                        # Título, meta tags OG e fontes (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── firebase-applet-config.json       # Credenciais públicas Web do projeto Firebase e databaseId
├── firebase-blueprint.json           # Schema formal (IR) das entidades e coleções do Firestore
├── firestore.rules                   # Regras de segurança (RBAC, validação de schema, isolamento de PII)
├── eslint.config.mjs                 # Config ESLint com @firebase/eslint-plugin-security-rules
├── .env.example                      # Variáveis de ambiente de referência (AdSense, GEMINI_API_KEY, APP_URL)
├── src/
│   ├── main.tsx                      # Entry point com ErrorBoundary
│   ├── App.tsx                       # Estado global, roteamento por seções e handlers de Auth/Firestore
│   ├── types.ts                      # Tipos TypeScript de domínio (Feed, Marketplace, LGPD, Lives, Cupons)
│   ├── firebase.ts                   # Inicialização SDK, refresh de token verificado e handleFirestoreError
│   ├── services/
│   │   ├── socialCloudDb.ts          # Feed, comentários, DMs, fandoms, lives, wishlist, lojas fixas e cupons
│   │   ├── marketplaceDb.ts          # Produtos, pedidos, livro-razão de transações e avaliações
│   │   └── accountComplianceDb.ts    # user_accounts (PII isolada), aceites legais, protocolos LGPD e denúncias
│   ├── components/
│   │   ├── Sidebar.tsx               # Navegação lateral + atalhos de Fandoms e Cupons/Administração
│   │   ├── TopBar.tsx                # Barra superior, busca global e acesso à conta
│   │   ├── FeedView.tsx              # Feed social, hashtags, pin de produtos e central rápida
│   │   ├── LivesReelsView.tsx        # Lives & Reels 9:16 com sacolinha e chat ao vivo
│   │   ├── EntretenimentoView.tsx    # BoxNerd (16 slots), catálogo de fandoms e APIs públicas
│   │   ├── FandomsView.tsx           # Comunidades de fandom, criadores e YouTubers
│   │   ├── FandomGroupRoom.tsx       # Sala de grupo com texto, foto, vídeo e enquete
│   │   ├── LojasView.tsx             # Vitrine, Box FN42 Oficial, Painel de Cupons, Vender e Pedidos
│   │   ├── CarrinhoView.tsx          # Carrinho, cálculo de frete, cupons, Moedas FN42 e checkout demo
│   │   ├── PerfilView.tsx            # Perfil público, curtidas/wishlist, lixeira e conquistas
│   │   ├── AuthModal.tsx             # Login, cadastro com aceite legal, recuperação de senha e verificação
│   │   ├── AccountSettingsModal.tsx  # Dados pessoais, segurança, privacidade/LGPD, termos e exclusão
│   │   ├── CouponPickerModal.tsx     # Carteira Espaço de Cupons FN42 (troca de XP/Moedas e metas)
│   │   ├── ProductDetailModal.tsx    # Detalhes do item, variações e avaliações
│   │   ├── AdSenseSlot.tsx           # Blocos Google AdSense configuráveis via VITE_ADSENSE_*
│   │   ├── LegalDocsModal.tsx        # Termos de Uso, Privacidade, Cookies, Compras e Regras
│   │   └── ReportModal.tsx           # Fluxo de denúncia e moderação
│   ├── data/
│   │   ├── seed.ts                   # Catálogo inicial, cupons padrão, ofertas Box e perfis iniciais
│   │   └── legalDocs.ts              # Textos versionados dos documentos legais e LGPD
│   └── utils/
│       ├── feedAlgorithm.ts          # Ranqueamento "Para Você" baseado em interesses e histórico
│       └── imageUpload.ts            # Utilitários de compressão/preview local de imagens
```

---

## 4. Coleções do Firestore & Regras de Segurança

Todas as coleções abaixo estão descritas em `firebase-blueprint.json` e protegidas em `firestore.rules`.

### A. Marketplace, Caixas & Cupons
| Coleção | Leitura Pública (`get`/`list`) | Escrita | Finalidade |
| --- | --- | --- | --- |
| `marketplace_products` | Sim (`stock >= 0`) | Dono da loja (`sellerId == uid`) ou Admin | Produtos cadastrados por vendedores e loja oficial |
| `marketplace_orders` | Não (apenas comprador, vendedor ou Admin) | Comprador na criação; transições atômicas em batch | Pedidos do carrinho e status de envio |
| `payment_transactions` | Não (apenas comprador, vendedor ou Admin) | Criação atômica vinculada ao pedido; Admin | Livro-razão imutável de eventos financeiros/logísticos |
| `product_reviews` | Sim (`rating >= 1 && rating <= 5`) | Usuário verificado (`authorId == uid`); exclusão autor/Admin | Avaliações de produtos |
| `store_config` | Sim (`levePrice > 0`) | Apenas Admin | Configuração dinâmica das Caixas Box Oficiais |
| `seller_stores` | Sim (`locked == true`) | 1 loja fixa por conta verificada (`sellerId == uid`); edição apenas Admin | Identidade fixa da loja de cada vendedor |
| `store_coupons` | Sim (`xpCost >= 0`) | Apenas Admin | Cupons e campanhas promocionais (desconto %, frete grátis, Box 2x1) |

### B. Rede Social, Fandoms & Lives
| Coleção | Leitura Pública | Escrita |
| --- | --- | --- |
| `public_profiles` | Sim (`visibility in ['Público', 'Amigos']`) | Dono (`userId == uid`) ou Admin (sem PII sensível) |
| `feed_posts` | Sim (`likesCount >= 0`) | Autor verificado (`authorId == uid`) |
| `feed_comments` | Sim (`authorBadge in [...]`) | Usuário verificado |
| `direct_messages` | Não (remetente, destinatário ou Admin) | Remetente (`senderId == uid`) |
| `fandom_groups` | Sim (`membersCount >= 0`) | Dono do grupo ou Admin |
| `fandom_group_posts` | Sim (`likesCount >= 0`) | Autor verificado |
| `fandom_group_comments` | Sim (`authorBadge in [...]`) | Usuário verificado |
| `live_streams` | Sim (`viewersCount >= 0`) | Host verificado (`hostId == uid`) |
| `live_chat_messages` | Sim (`streamId != ''`) | Autor verificado |
| `user_collections` | Não (apenas `ownerId == uid` ou Admin) | Dono verificado |
| `user_wishlist` | Não (apenas `ownerId == uid` ou Admin) | Dono verificado |

### C. Contas Privadas (PII), LGPD & Moderação
| Coleção | Acesso | Observação |
| --- | --- | --- |
| `user_accounts` | Apenas dono (`userId == uid`) ou Admin | Isola e-mail, consentimentos e status da conta |
| `legal_acceptances` | Apenas dono (`userId == uid`) ou Admin | Registro imutável de aceite dos Termos/Privacidade |
| `privacy_requests` | Apenas dono (`userId == uid`) ou Admin | Protocolos LGPD (acesso, correção, exclusão, oposição) |
| `moderation_reports` | Leitura restrita ao denunciante ou Admin | Denúncias de conteúdo, fraude ou segurança |
| `admins` | `get` apenas pelo próprio UID; `list`/`write` bloqueados | Registro opcional adicional de administradores |

### Padrões Obrigatórios ao Alterar Queries ou Regras
1. **Regras não são filtros:** No Firestore, toda consulta `list` em coleção com regra `resource.data.*` precisa enviar a cláusula `where(...)` correspondente (ex.: `where('stock', '>=', 0)`, `where('xpCost', '>=', 0)`). Prefira ordenar resultados em memória (JavaScript) após `limit(...)` para não depender de índices compostos manuais.
2. **Renovação de token após verificação de e-mail:** Sempre use `ensureFreshVerifiedToken()` / `reloadCurrentAuthUser()` (`src/firebase.ts`), pois `user.reload()` sozinho não atualiza a claim `email_verified` dentro do JWT enviado ao Firestore.
3. **Tratamento estruturado de erros:** Toda chamada Firestore usa `handleFirestoreError(err, operationType, path)` para diagnóstico e `mapFirebaseAuthError(err)` para exibir mensagens amigáveis na UI sem expor JSON técnico.

---

## 5. Variáveis de Ambiente

Copie `.env.example` para `.env.local` caso rode localmente:

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="http://localhost:3000"

# Google AdSense (opcional; sem preencher, os slots exibem o placeholder temporário)
VITE_ADSENSE_CLIENT=""
VITE_ADSENSE_SLOT=""
```

---

## 6. Comandos de Desenvolvimento & Build

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento (porta 3000)
npm run dev

# Checagem de tipos TypeScript
npm run lint

# Validar regras do Firestore com ESLint de segurança
npx eslint firestore.rules

# Gerar build de produção (pasta dist/ estática)
npm run build
```

---

## 7. Limitações Atuais & Checklist Pré-Produção Real

- **Pagamentos & Frete:** O checkout em `CarrinhoView.tsx` e os eventos em `payment_transactions` são **demonstrativos** (não há cobrança real por cartão, Pix ou boleto nem cálculo via API dos Correios). Para produção real, integre um gateway (ex.: Mercado Pago, Asaas, Pagar.me ou Stripe) via backend/Cloud Functions com webhooks validando assinatura.
- **Revisão Jurídica:** Os documentos em `src/data/legalDocs.ts` são modelos estruturais. Antes de operar comercialmente, atualize com CNPJ/MEI, endereço comercial, canal oficial do encarregado de dados (DPO) e revisão jurídica especializada em LGPD e CDC.
- **Regras de Segurança:** Revise `firestore.rules` e rode `npx eslint firestore.rules` sempre que adicionar novas coleções para o painel de anúncios/ganhos.
