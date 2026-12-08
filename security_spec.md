# Security Specification — Marketplace Ficha Nerd 42

## Phase 0: Data Invariants
1. **Product Ownership (`marketplace_products`)**: Every registered store product must carry `sellerId == request.auth.uid`, valid SKU/ID format (`^[a-zA-Z0-9_\-]+$`), positive numeric `price > 0`, integer `stock >= 0`, bounded strings, server timestamps (`createdAt == request.time`, `updatedAt == request.time`), and ZERO PII fields (`email`, `phone`, `address`).
2. **Order & Payment Integrity (`marketplace_orders`)**: An order cannot be created without `buyerId == request.auth.uid`, initial `shippingStatus == 'aguardando_pagamento'` and `paymentStatus == 'aguardando_pagamento'`, and an atomic companion entry in `payment_transactions/{orderId}_criacao_pedido` verified via `existsAfter()`.
3. **Strict State Machine & Terminal Lock**: Shipping transitions on `marketplace_orders` must advance strictly step-by-step:
   - `aguardando_pagamento` -> `pago` (with `paymentStatus == 'pago'`) + `payment_transactions/{orderId}_pagamento_confirmado`
   - `pago` -> `em_separacao` + `payment_transactions/{orderId}_separacao_estoque`
   - `em_separacao` -> `em_transito` (with non-empty `trackingCode`) + `payment_transactions/{orderId}_despacho_frete`
   - `em_transito` -> `entregue` + `payment_transactions/{orderId}_entrega_concluida`
   - Once `shippingStatus == 'entregue'`, all subsequent non-admin updates are blocked.
4. **Ledger Immutability (`payment_transactions`)**: Every transaction entry requires an existing/atomically-created parent `marketplace_orders/{orderId}` (`existsAfter()`), valid `buyerId`/`sellerId` access, and cannot be edited or deleted by non-admins.
5. **Verified Identity & Anti-Spoofing**: All writes require `request.auth != null && request.auth.token.email_verified == true`. Admin bootstrap requires `request.auth.token.email == 'lognick97@gmail.com' && request.auth.token.email_verified == true` or membership in `/admins/{uid}`.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Product Create**: `{ ...validProduct, isOfficialVerified: true }` -> Blocked by `keys().hasOnly(...)`.
2. **Identity Spoofing on Product Create**: `{ ...validProduct, sellerId: "victim_uid" }` -> Blocked by `incoming().sellerId == request.auth.uid`.
3. **Resource Poisoning / Path ID Overflow**: Writing to `/marketplace_products/AAAA...150chars...` or invalid chars `bad/id$` -> Blocked by `isValidId()`.
4. **Client Timestamp Forgery**: `{ ...validProduct, createdAt: "2020-01-01T00:00:00Z" }` -> Blocked by `incoming().createdAt == request.time`.
5. **Negative Price / Stock Exhaustion**: `{ ...validProduct, price: -50, stock: -3 }` -> Blocked by `price > 0 && stock >= 0`.
6. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a product -> Blocked by `isVerifiedUser()`.
7. **Admin Email Spoof**: User with `email: "lognick97@gmail.com"` and `email_verified: false` updating another seller's product -> Blocked by `email_verified == true`.
8. **Orphan Order Without Ledger Atomicity**: Creating `marketplace_orders/ord-1` outside a batch without `payment_transactions/ord-1_criacao_pedido` -> Blocked by `existsAfter(...)`.
9. **State Shortcutting on Order**: Updating order directly from `aguardando_pagamento` to `entregue` -> Blocked by step-by-step transition gate.
10. **Terminal State Mutation**: Updating an order whose `shippingStatus == 'entregue'` as non-admin -> Blocked by terminal state lock.
11. **Order Buyer Tampering / Blanket List**: User B listing `marketplace_orders` without `buyerId == uid || sellerId == uid` -> Blocked by `allow list` check on `resource.data`.
12. **Ledger History Rewrite**: Non-admin attempting `update` or `delete` on `payment_transactions/{txId}` -> Blocked by immutable ledger rule.

## Phase 0 Extension: Conta, LGPD, Aceites e Moderação
6. **Account PII Isolation (`user_accounts/{userId}`)**: Only verified `userId == request.auth.uid` (or `isAdmin()`) may `get` or `list` private account data; `userId` and `createdAt` are immutable; non-admin updates are blocked once `accountStatus == 'exclusao_solicitada'`.
7. **Legal Acceptance Immutability (`legal_acceptances/{acceptanceId}`)**: Verified users can only `create`, `get`, and `list` their own versioned records (`userId == request.auth.uid`) with `createdAt == request.time`; updates/deletes require `isAdmin()`.
8. **LGPD Protocol Integrity (`privacy_requests/{requestId}`)**: Verified users can create requests with `userId == request.auth.uid` and valid initial status (`recebida` or `retencao_legal_aplicada` for `exclusao`); only admins can transition status or delete.
9. **Moderation Report Isolation (`moderation_reports/{reportId}`)**: Verified reporters can create (`status == 'recebida'`) and read/list only their own reports (`reporterId == request.auth.uid`); triage status updates (`em_analise`, `resolvida`) require `isAdmin()`.
10. **Product Review Integrity (`product_reviews/{reviewId}`)**: Public non-PII read (`rating` in `1..5`); verified users can create reviews only with `authorId == request.auth.uid`, integer `rating` in `1..5`, bounded comment (`1..400`), `createdAt == request.time`, and zero PII fields; only the review author or an admin may delete.

## Phase 0 Extension: Rede Social Conectada, Mensagens, Fandoms, Lives & Perfil na Nuvem
11. **Public Profiles (`public_profiles/{userId}`)**: PII-free collector showcase (`userId == request.auth.uid`, no email/phone/address); non-admin cannot self-assign `oficial`/`equipe`/`patrocinado` badge (`badge == 'destaque'` on create, `badge` immutable on non-admin update); arrays strictly bounded (`boxNerdSlots <= 16`, `unlockedCouponIds <= 30`, `followedUsernames <= 200`, `followedYoutuberIds <= 50`, `joinedGroupIds <= 80`, `claimedBoxMilestones <= 10`).
12. **Shared Feed & Comments (`feed_posts`, `feed_comments`)**: Verified authors set `authorId == request.auth.uid` and server `createdAt == request.time`; comments verify parent `exists(feed_posts/{postId})`; non-owners may ONLY adjust `likesCount` (`±1`) or `commentsCount` (`+1`) via strict `affectedKeys().hasOnly(...)` action branches; only author/admin can edit content or delete.
13. **Private Direct Messages (`direct_messages/{messageId}`)**: Strictly readable and listable ONLY when `senderId == request.auth.uid || recipientId == request.auth.uid || isAdmin()`; sender must match `request.auth.uid`; only the recipient can mark `read: true`.
14. **Fandom Groups, Group Posts & Comments (`fandom_groups`, `fandom_group_posts`, `fandom_group_comments`)**: Group posts/comments validate parent existence via `exists()`; poll option arrays capped at `<= 6`; members/voters can update only `membersCount` (`±1`) or `likesCount`/`pollOptionVotes` via strict `affectedKeys().hasOnly(...)` action branches.
15. **Live Streams & Live Chat (`live_streams`, `live_chat_messages`)**: Verified hosts publish with `hostId == request.auth.uid` and `productIds.size() <= 20`; live chat requires `exists(live_streams/{streamId})` and `authorId == request.auth.uid`.
16. **Owner-Only Collections & Wishlist (`user_collections`, `user_wishlist`)**: Strict owner isolation (`ownerId == request.auth.uid || isAdmin()`) on `get`, `list`, `create`, `update`, and `delete`.
17. **Official Box Config (`store_config/{configId}`)**: Public read (`get`), admin-only write (`isAdmin()`).

