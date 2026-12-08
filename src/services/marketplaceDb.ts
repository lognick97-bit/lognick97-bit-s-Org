import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  ArcadeBadgeType,
  CartItem,
  CheckoutPayload,
  ItemCategory,
  MarketplaceOrder,
  MarketplaceProduct,
  OrderShippingStatus,
  PaymentStatus,
  PaymentTransaction,
  ProductReview,
} from '../types';

const PRODUCTS_COL = 'marketplace_products';
const ORDERS_COL = 'marketplace_orders';
const TRANSACTIONS_COL = 'payment_transactions';
const REVIEWS_COL = 'product_reviews';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function cleanId(raw: string, fallbackPrefix: string): string {
  const sanitized = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (!sanitized || !ID_PATTERN.test(sanitized)) {
    return `${fallbackPrefix}_${Date.now()}`;
  }
  return sanitized;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function formatTs(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof ts === 'string') return ts;
  return 'Agora';
}

function tsMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return 0;
}

export async function fetchMarketplaceProducts(): Promise<MarketplaceProduct[]> {
  try {
    const q = query(
      collection(db, PRODUCTS_COL),
      where('stock', '>=', 0),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: tsMillis(data.createdAt),
          item: {
            id: d.id,
            sellerId: String(data.sellerId || ''),
            storeName: String(data.storeName || ''),
            storeBadge: (data.storeBadge || 'oficial') as ArcadeBadgeType,
            title: String(data.title || ''),
            sku: String(data.sku || ''),
            category: (data.category || 'Figures') as ItemCategory,
            price: Number(data.price || 0),
            oldPrice:
              typeof data.oldPrice === 'number' ? data.oldPrice : undefined,
            stock: Number(data.stock || 0),
            freeShippingEligible: Boolean(data.freeShippingEligible),
            shippingOrigin: String(data.shippingOrigin || 'São Paulo, SP'),
            image: String(data.image || ''),
            tag: String(data.tag || 'Novo'),
            createdAt: formatTs(data.createdAt),
            updatedAt: formatTs(data.updatedAt),
          },
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COL);
  }
}

export interface NewStoreProductInput {
  storeName: string;
  storeBadge: ArcadeBadgeType;
  title: string;
  sku: string;
  category: ItemCategory;
  price: number;
  oldPrice?: number;
  stock: number;
  freeShippingEligible: boolean;
  shippingOrigin: string;
  image: string;
  tag: string;
}

export async function registerStoreProduct(
  sellerId: string,
  input: NewStoreProductInput
): Promise<MarketplaceProduct> {
  const productId = cleanId(`prod_${Date.now()}`, 'prod');
  const docPath = `${PRODUCTS_COL}/${productId}`;

  const cleanSellerId = cleanId(sellerId, 'seller');
  const cleanStoreName = clampString(input.storeName, 80);
  const cleanTitle = clampString(input.title, 140);
  const cleanSku = cleanId(input.sku || `SKU_${Date.now()}`, 'SKU').slice(0, 40);
  const cleanOrigin = clampString(input.shippingOrigin || 'São Paulo, SP', 80);
  const cleanImage = clampString(input.image, 500);
  const cleanTag = clampString(input.tag || 'Cadastro Loja', 40);
  const price = Math.max(0.01, Math.min(1000000, Number(input.price)));
  const stock = Math.max(0, Math.min(100000, Math.floor(Number(input.stock))));

  const payload: Record<string, unknown> = {
    sellerId: cleanSellerId,
    storeName: cleanStoreName,
    storeBadge: input.storeBadge,
    title: cleanTitle,
    sku: cleanSku,
    category: input.category,
    price,
    stock,
    freeShippingEligible: Boolean(input.freeShippingEligible),
    shippingOrigin: cleanOrigin,
    image: cleanImage,
    tag: cleanTag,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.oldPrice === 'number' && input.oldPrice > price) {
    payload.oldPrice = Math.min(1000000, input.oldPrice);
  }

  try {
    await setDoc(doc(db, PRODUCTS_COL, productId), payload);
    return {
      id: productId,
      sellerId: cleanSellerId,
      storeName: cleanStoreName,
      storeBadge: input.storeBadge,
      title: cleanTitle,
      sku: cleanSku,
      category: input.category,
      price,
      oldPrice:
        typeof payload.oldPrice === 'number' ? payload.oldPrice : undefined,
      stock,
      freeShippingEligible: Boolean(input.freeShippingEligible),
      shippingOrigin: cleanOrigin,
      image: cleanImage,
      tag: cleanTag,
      createdAt: 'Agora',
      updatedAt: 'Agora',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateStoreProductStock(
  productId: string,
  nextStock: number
): Promise<void> {
  const safeId = cleanId(productId, 'prod');
  const docPath = `${PRODUCTS_COL}/${safeId}`;
  const stock = Math.max(0, Math.min(100000, Math.floor(nextStock)));

  try {
    await updateDoc(doc(db, PRODUCTS_COL, safeId), {
      stock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export interface UpdateStoreProductInput {
  title: string;
  price: number;
  oldPrice?: number;
  stock: number;
  freeShippingEligible: boolean;
  shippingOrigin: string;
  image: string;
  tag: string;
}

export async function updateStoreProductDetails(
  productId: string,
  input: UpdateStoreProductInput
): Promise<UpdateStoreProductInput> {
  const safeId = cleanId(productId, 'prod');
  const docPath = `${PRODUCTS_COL}/${safeId}`;
  const cleanTitle = clampString(input.title, 140);
  const cleanOrigin = clampString(input.shippingOrigin || 'São Paulo, SP', 80);
  const cleanImage = clampString(input.image, 500);
  const cleanTag = clampString(input.tag || 'Cadastro Loja', 40);
  const price = Math.max(0.01, Math.min(1000000, Number(input.price)));
  const stock = Math.max(0, Math.min(100000, Math.floor(Number(input.stock))));
  const cleanOldPrice =
    typeof input.oldPrice === 'number' && input.oldPrice > price
      ? Math.min(1000000, Number(input.oldPrice))
      : 0;

  try {
    await updateDoc(doc(db, PRODUCTS_COL, safeId), {
      title: cleanTitle,
      price,
      oldPrice: cleanOldPrice,
      stock,
      freeShippingEligible: Boolean(input.freeShippingEligible),
      shippingOrigin: cleanOrigin,
      image: cleanImage,
      tag: cleanTag,
      updatedAt: serverTimestamp(),
    });
    return {
      title: cleanTitle,
      price,
      oldPrice: cleanOldPrice > price ? cleanOldPrice : undefined,
      stock,
      freeShippingEligible: Boolean(input.freeShippingEligible),
      shippingOrigin: cleanOrigin,
      image: cleanImage,
      tag: cleanTag,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteStoreProduct(productId: string): Promise<void> {
  const safeId = cleanId(productId, 'prod');
  const docPath = `${PRODUCTS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function createOrderAndTransaction(params: {
  buyerId: string;
  buyerName: string;
  items: CartItem[];
  checkout: CheckoutPayload;
  sellerIdResolver?: (item: CartItem) => string;
}): Promise<{ order: MarketplaceOrder; transaction: PaymentTransaction }> {
  const { buyerId, buyerName, items, checkout, sellerIdResolver } = params;
  const orderId = cleanId(`ord_${Date.now()}`, 'ord');
  const orderCode = `FN42-${String(Date.now()).slice(-6)}`;
  const primaryItem = items[0];
  const resolvedSellerId = cleanId(
    (primaryItem && sellerIdResolver?.(primaryItem)) || 'loja_parceira_fn42',
    'loja_parceira_fn42'
  );
  const storeName = clampString(
    primaryItem?.storeName || 'Loja Parceira FN42',
    80
  );
  const itemCount = Math.max(
    1,
    Math.min(
      500,
      items.reduce((sum, item) => sum + item.quantity, 0)
    )
  );
  const itemsSummary = clampString(
    items.map((i) => `${i.quantity}x ${i.title}`).join(', ') || 'Pedido FN42',
    240
  );
  const primaryProductId = cleanId(
    primaryItem?.id || 'offer_default',
    'offer_default'
  );
  const cleanBuyerId = cleanId(buyerId, 'buyer');
  const cleanBuyerName = clampString(buyerName || 'Colecionador FN42', 80);
  const cleanCouponCode = clampString(checkout.couponCode || '', 32);

  const orderRef = doc(db, ORDERS_COL, orderId);
  const txId = `${orderId}_criacao_pedido`;
  const txRef = doc(db, TRANSACTIONS_COL, txId);

  const orderDocPayload = {
    orderCode,
    buyerId: cleanBuyerId,
    buyerName: cleanBuyerName,
    sellerId: resolvedSellerId,
    storeName,
    itemCount,
    itemsSummary,
    primaryProductId,
    subtotal: Number(checkout.subtotal.toFixed(2)),
    discountAmount: Number(checkout.discountAmount.toFixed(2)),
    shippingFee: Number(checkout.shippingFee.toFixed(2)),
    totalAmount: Number(checkout.totalAmount.toFixed(2)),
    couponCode: cleanCouponCode,
    paymentMethod: checkout.paymentMethod,
    paymentStatus: 'aguardando_pagamento' as PaymentStatus,
    shippingCarrier: checkout.shippingCarrier,
    shippingStatus: 'aguardando_pagamento' as OrderShippingStatus,
    trackingCode: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const txNote = clampString(
    `Pedido criado via ${checkout.paymentMethod} · ${checkout.shippingCarrier}`,
    180
  );

  const txDocPayload = {
    orderId,
    orderCode,
    buyerId: cleanBuyerId,
    sellerId: resolvedSellerId,
    storeName,
    eventType: 'criacao_pedido' as const,
    paymentMethod: checkout.paymentMethod,
    paymentStatus: 'aguardando_pagamento' as PaymentStatus,
    shippingStatus: 'aguardando_pagamento' as OrderShippingStatus,
    amount: Number(checkout.totalAmount.toFixed(2)),
    shippingFee: Number(checkout.shippingFee.toFixed(2)),
    trackingCode: '',
    note: txNote,
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(orderRef, orderDocPayload);
    batch.set(txRef, txDocPayload);
    await batch.commit();

    return {
      order: {
        id: orderId,
        ...orderDocPayload,
        createdAt: 'Agora',
        updatedAt: 'Agora',
      },
      transaction: {
        id: txId,
        ...txDocPayload,
        createdAt: 'Agora',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function advanceOrderTransition(
  order: MarketplaceOrder,
  customTrackingCode?: string
): Promise<{ updatedOrder: MarketplaceOrder; transaction: PaymentTransaction }> {
  const orderRef = doc(db, ORDERS_COL, order.id);

  let nextPaymentStatus: PaymentStatus = order.paymentStatus;
  let nextShippingStatus: OrderShippingStatus = order.shippingStatus;
  let nextTrackingCode = order.trackingCode;
  let eventType: PaymentTransaction['eventType'];
  let txSuffix: string;
  let note: string;
  let orderUpdates: Record<string, unknown>;

  if (order.shippingStatus === 'aguardando_pagamento') {
    nextPaymentStatus = 'pago';
    nextShippingStatus = 'pago';
    eventType = 'pagamento_confirmado';
    txSuffix = 'pagamento_confirmado';
    note = `Pagamento confirmado via ${order.paymentMethod}`;
    orderUpdates = {
      paymentStatus: nextPaymentStatus,
      shippingStatus: nextShippingStatus,
      updatedAt: serverTimestamp(),
    };
  } else if (order.shippingStatus === 'pago') {
    nextShippingStatus = 'em_separacao';
    eventType = 'separacao_estoque';
    txSuffix = 'separacao_estoque';
    note = `Pedido separado e embalado por ${order.storeName}`;
    orderUpdates = {
      shippingStatus: nextShippingStatus,
      updatedAt: serverTimestamp(),
    };
  } else if (order.shippingStatus === 'em_separacao') {
    nextShippingStatus = 'em_transito';
    nextTrackingCode = clampString(
      customTrackingCode?.trim() ||
        `FN42BR${String(Date.now()).slice(-6)}`,
      40
    );
    eventType = 'despacho_frete';
    txSuffix = 'despacho_frete';
    note = `Despachado via ${order.shippingCarrier} · Rastreio ${nextTrackingCode}`;
    orderUpdates = {
      shippingStatus: nextShippingStatus,
      trackingCode: nextTrackingCode,
      updatedAt: serverTimestamp(),
    };
  } else if (order.shippingStatus === 'em_transito') {
    nextShippingStatus = 'entregue';
    eventType = 'entrega_concluida';
    txSuffix = 'entrega_concluida';
    note = `Entrega confirmada ao comprador (${order.buyerName})`;
    orderUpdates = {
      shippingStatus: nextShippingStatus,
      updatedAt: serverTimestamp(),
    };
  } else {
    throw new Error('Pedido já está com entrega concluída.');
  }

  const txId = `${order.id}_${txSuffix}`;
  const txRef = doc(db, TRANSACTIONS_COL, txId);
  const txDocPayload = {
    orderId: order.id,
    orderCode: order.orderCode,
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    storeName: order.storeName,
    eventType,
    paymentMethod: order.paymentMethod,
    paymentStatus: nextPaymentStatus,
    shippingStatus: nextShippingStatus,
    amount: order.totalAmount,
    shippingFee: order.shippingFee,
    trackingCode: nextTrackingCode,
    note: clampString(note, 180),
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.update(orderRef, orderUpdates);
    batch.set(txRef, txDocPayload);
    await batch.commit();

    return {
      updatedOrder: {
        ...order,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        trackingCode: nextTrackingCode,
        updatedAt: 'Agora',
      },
      transaction: {
        id: txId,
        ...txDocPayload,
        createdAt: 'Agora',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${order.id}`);
  }
}

export async function cancelOrRefundOrderTransition(
  order: MarketplaceOrder,
  action: 'cancelar' | 'reembolsar',
  reason?: string
): Promise<{ updatedOrder: MarketplaceOrder; transaction: PaymentTransaction }> {
  const orderRef = doc(db, ORDERS_COL, order.id);

  let nextPaymentStatus: PaymentStatus = order.paymentStatus;
  let nextShippingStatus: OrderShippingStatus;
  let eventType: PaymentTransaction['eventType'];
  let txSuffix: string;
  let note: string;

  if (action === 'cancelar') {
    if (
      order.shippingStatus !== 'aguardando_pagamento' &&
      order.shippingStatus !== 'pago' &&
      order.shippingStatus !== 'em_separacao'
    ) {
      throw new Error('Pedido já despachado ou encerrado; solicite reembolso.');
    }
    nextShippingStatus = 'cancelado';
    if (order.paymentStatus === 'pago') {
      nextPaymentStatus = 'estornado';
    }
    eventType = 'pedido_cancelado';
    txSuffix = 'pedido_cancelado';
    note =
      reason?.trim() ||
      `Pedido cancelado${
        nextPaymentStatus === 'estornado' ? ' com estorno automático' : ''
      }`;
  } else {
    if (
      order.paymentStatus !== 'pago' ||
      (order.shippingStatus !== 'pago' &&
        order.shippingStatus !== 'em_separacao' &&
        order.shippingStatus !== 'em_transito' &&
        order.shippingStatus !== 'entregue')
    ) {
      throw new Error('Somente pedidos pagos podem solicitar reembolso.');
    }
    nextShippingStatus = 'reembolsado';
    nextPaymentStatus = 'estornado';
    eventType = 'reembolso_solicitado';
    txSuffix = 'reembolso_solicitado';
    note =
      reason?.trim() ||
      `Reembolso aprovado e valor estornado via ${order.paymentMethod}`;
  }

  const txId = `${order.id}_${txSuffix}`;
  const txRef = doc(db, TRANSACTIONS_COL, txId);
  const txDocPayload = {
    orderId: order.id,
    orderCode: order.orderCode,
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    storeName: order.storeName,
    eventType,
    paymentMethod: order.paymentMethod,
    paymentStatus: nextPaymentStatus,
    shippingStatus: nextShippingStatus,
    amount: order.totalAmount,
    shippingFee: order.shippingFee,
    trackingCode: order.trackingCode,
    note: clampString(note, 180),
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.update(orderRef, {
      paymentStatus: nextPaymentStatus,
      shippingStatus: nextShippingStatus,
      updatedAt: serverTimestamp(),
    });
    batch.set(txRef, txDocPayload);
    await batch.commit();

    return {
      updatedOrder: {
        ...order,
        paymentStatus: nextPaymentStatus,
        shippingStatus: nextShippingStatus,
        updatedAt: 'Agora',
      },
      transaction: {
        id: txId,
        ...txDocPayload,
        createdAt: 'Agora',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${order.id}`);
  }
}

export async function fetchUserOrdersAndTransactions(uid: string): Promise<{
  orders: MarketplaceOrder[];
  transactions: PaymentTransaction[];
}> {
  const safeUid = cleanId(uid, 'user');
  try {
    const [buyerOrdersSnap, sellerOrdersSnap, buyerTxSnap, sellerTxSnap] =
      await Promise.all([
        getDocs(
          query(
            collection(db, ORDERS_COL),
            where('buyerId', '==', safeUid),
            limit(50)
          )
        ),
        getDocs(
          query(
            collection(db, ORDERS_COL),
            where('sellerId', '==', safeUid),
            limit(50)
          )
        ),
        getDocs(
          query(
            collection(db, TRANSACTIONS_COL),
            where('buyerId', '==', safeUid),
            limit(50)
          )
        ),
        getDocs(
          query(
            collection(db, TRANSACTIONS_COL),
            where('sellerId', '==', safeUid),
            limit(50)
          )
        ),
      ]);

    const orderMap = new Map<string, { item: MarketplaceOrder; sortMs: number }>();
    for (const d of [...buyerOrdersSnap.docs, ...sellerOrdersSnap.docs]) {
      const data = d.data();
      orderMap.set(d.id, {
        sortMs: tsMillis(data.updatedAt) || tsMillis(data.createdAt),
        item: {
          id: d.id,
          orderCode: String(data.orderCode || d.id),
          buyerId: String(data.buyerId || ''),
          buyerName: String(data.buyerName || ''),
          sellerId: String(data.sellerId || ''),
          storeName: String(data.storeName || ''),
          itemCount: Number(data.itemCount || 1),
          itemsSummary: String(data.itemsSummary || ''),
          primaryProductId: String(data.primaryProductId || ''),
          subtotal: Number(data.subtotal || 0),
          discountAmount: Number(data.discountAmount || 0),
          shippingFee: Number(data.shippingFee || 0),
          totalAmount: Number(data.totalAmount || 0),
          couponCode: String(data.couponCode || ''),
          paymentMethod: (data.paymentMethod || 'Pix') as MarketplaceOrder['paymentMethod'],
          paymentStatus: (data.paymentStatus || 'aguardando_pagamento') as PaymentStatus,
          shippingCarrier: (data.shippingCarrier || 'Correios PAC') as MarketplaceOrder['shippingCarrier'],
          shippingStatus: (data.shippingStatus || 'aguardando_pagamento') as OrderShippingStatus,
          trackingCode: String(data.trackingCode || ''),
          createdAt: formatTs(data.createdAt),
          updatedAt: formatTs(data.updatedAt),
        },
      });
    }

    const txMap = new Map<string, { item: PaymentTransaction; sortMs: number }>();
    for (const d of [...buyerTxSnap.docs, ...sellerTxSnap.docs]) {
      const data = d.data();
      txMap.set(d.id, {
        sortMs: tsMillis(data.createdAt),
        item: {
          id: d.id,
          orderId: String(data.orderId || ''),
          orderCode: String(data.orderCode || ''),
          buyerId: String(data.buyerId || ''),
          sellerId: String(data.sellerId || ''),
          storeName: String(data.storeName || ''),
          eventType: (data.eventType || 'criacao_pedido') as PaymentTransaction['eventType'],
          paymentMethod: (data.paymentMethod || 'Pix') as PaymentTransaction['paymentMethod'],
          paymentStatus: (data.paymentStatus || 'aguardando_pagamento') as PaymentStatus,
          shippingStatus: (data.shippingStatus || 'aguardando_pagamento') as OrderShippingStatus,
          amount: Number(data.amount || 0),
          shippingFee: Number(data.shippingFee || 0),
          trackingCode: String(data.trackingCode || ''),
          note: String(data.note || ''),
          createdAt: formatTs(data.createdAt),
        },
      });
    }

    const orders = Array.from(orderMap.values())
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);

    const transactions = Array.from(txMap.values())
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);

    return { orders, transactions };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
  }
}

export async function fetchProductReviews(): Promise<ProductReview[]> {
  try {
    const q = query(
      collection(db, REVIEWS_COL),
      where('rating', '>=', 1),
      where('rating', '<=', 5),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          sortMs: tsMillis(data.createdAt),
          item: {
            id: d.id,
            productId: String(data.productId || ''),
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || 'Colecionador'),
            authorUsername: String(data.authorUsername || 'colecionador'),
            rating: Math.max(
              1,
              Math.min(5, Math.round(Number(data.rating || 5)))
            ),
            comment: String(data.comment || ''),
            variantLabel: data.variantLabel
              ? String(data.variantLabel)
              : undefined,
            verifiedPurchase: Boolean(data.verifiedPurchase),
            createdAt: formatTs(data.createdAt),
          },
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REVIEWS_COL);
  }
}

export async function createProductReview(input: {
  productId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  rating: number;
  comment: string;
  variantLabel?: string;
  verifiedPurchase: boolean;
}): Promise<ProductReview> {
  const reviewId = cleanId(`rev_${Date.now()}`, 'rev');
  const docPath = `${REVIEWS_COL}/${reviewId}`;
  const cleanProductId = cleanId(input.productId, 'prod');
  const cleanAuthorId = cleanId(input.authorId, 'user');
  const cleanAuthorName = clampString(input.authorName || 'Colecionador FN42', 60);
  const cleanAuthorUsername = clampString(input.authorUsername || 'colecionador', 60);
  const cleanRating = Math.max(1, Math.min(5, Math.round(Number(input.rating))));
  const cleanComment = clampString(input.comment, 400);
  const cleanVariant = input.variantLabel
    ? clampString(input.variantLabel, 80)
    : undefined;

  const payload: Record<string, unknown> = {
    productId: cleanProductId,
    authorId: cleanAuthorId,
    authorName: cleanAuthorName,
    authorUsername: cleanAuthorUsername,
    rating: cleanRating,
    comment: cleanComment,
    verifiedPurchase: Boolean(input.verifiedPurchase),
    createdAt: serverTimestamp(),
  };

  if (cleanVariant) {
    payload.variantLabel = cleanVariant;
  }

  try {
    await setDoc(doc(db, REVIEWS_COL, reviewId), payload);
    return {
      id: reviewId,
      productId: cleanProductId,
      authorId: cleanAuthorId,
      authorName: cleanAuthorName,
      authorUsername: cleanAuthorUsername,
      rating: cleanRating,
      comment: cleanComment,
      variantLabel: cleanVariant,
      verifiedPurchase: Boolean(input.verifiedPurchase),
      createdAt: 'Agora',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteProductReview(reviewId: string): Promise<void> {
  const safeId = cleanId(reviewId, 'rev');
  const docPath = `${REVIEWS_COL}/${safeId}`;
  try {
    await deleteDoc(doc(db, REVIEWS_COL, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

