import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Address,
  Brand,
  CartItem,
  Category,
  Coupon,
  InventoryMovement,
  Order,
  Product,
  ProductReview,
  RailSettings,
  ReturnRequest,
  StoreSettings,
  UserProfile,
} from '../types/store';

const toIso = (val: unknown): string => {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
};

const safeId = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);

export async function fetchPublicCatalog(): Promise<{
  products: Product[];
  brands: Brand[];
  categories: Category[];
  railSettings: RailSettings | null;
  storeSettings: StoreSettings | null;
}> {
  let products: Product[] = [];
  let brands: Brand[] = [];
  let categories: Category[] = [];
  let railSettings: RailSettings | null = null;
  let storeSettings: StoreSettings | null = null;

  try {
    const pSnap = await getDocs(query(collection(db, 'products'), limit(100)));
    products = pSnap.docs.map((d) => d.data() as Product);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }

  try {
    const bSnap = await getDocs(query(collection(db, 'brands'), limit(50)));
    brands = bSnap.docs.map((d) => d.data() as Brand);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'brands');
  }

  try {
    const cSnap = await getDocs(query(collection(db, 'categories'), limit(50)));
    categories = cSnap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => a.order - b.order);
  } catch {
    // Categories collection may not be seeded yet
  }

  try {
    const rSnap = await getDoc(doc(db, 'storeConfig', 'rail'));
    if (rSnap.exists()) railSettings = rSnap.data() as RailSettings;
  } catch {
    // Public config may not be seeded yet
  }

  try {
    const sSnap = await getDoc(doc(db, 'storeConfig', 'settings'));
    if (sSnap.exists()) storeSettings = sSnap.data() as StoreSettings;
  } catch {
    // Public config may not be seeded yet
  }

  return { products, brands, categories, railSettings, storeSettings };
}

export async function seedCatalogToFirestore(
  products: Product[],
  brands: Brand[],
  categories: Category[],
  railSettings: RailSettings,
  storeSettings: StoreSettings
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const p of products) {
      batch.set(doc(db, 'products', safeId(p.id)), p);
    }
    for (const b of brands) {
      batch.set(doc(db, 'brands', safeId(b.id)), b);
    }
    for (const c of categories) {
      batch.set(doc(db, 'categories', safeId(c.id)), c);
    }
    batch.set(doc(db, 'storeConfig', 'rail'), railSettings);
    batch.set(doc(db, 'storeConfig', 'settings'), storeSettings);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}

export async function saveProductDoc(product: Product): Promise<void> {
  const path = `products/${safeId(product.id)}`;
  try {
    await setDoc(doc(db, 'products', safeId(product.id)), product);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${safeId(productId)}`;
  try {
    await deleteDoc(doc(db, 'products', safeId(productId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveBrandDoc(brand: Brand): Promise<void> {
  const path = `brands/${safeId(brand.id)}`;
  try {
    await setDoc(doc(db, 'brands', safeId(brand.id)), brand);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteBrandDoc(brandId: string): Promise<void> {
  const path = `brands/${safeId(brandId)}`;
  try {
    await deleteDoc(doc(db, 'brands', safeId(brandId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCategoryDoc(category: Category): Promise<void> {
  const path = `categories/${safeId(category.id)}`;
  try {
    await setDoc(doc(db, 'categories', safeId(category.id)), category);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  const path = `categories/${safeId(categoryId)}`;
  try {
    await deleteDoc(doc(db, 'categories', safeId(categoryId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveConfigDoc(
  configId: 'rail' | 'settings',
  data: RailSettings | StoreSettings
): Promise<void> {
  const path = `storeConfig/${configId}`;
  try {
    await setDoc(doc(db, 'storeConfig', configId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<Partial<UserProfile> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as Partial<UserProfile>) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: {
    fullName: string;
    email: string;
    mobile?: string;
    avatarInitials?: string;
    registeredAt?: string;
    profileCompleted: boolean;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      ownerUid: uid,
      fullName: profile.fullName.slice(0, 100),
      email: profile.email.slice(0, 160),
      mobile: (profile.mobile || '').slice(0, 20),
      avatarInitials: (profile.avatarInitials || 'SO').slice(0, 4),
      registeredAt: (profile.registeredAt || new Date().toISOString().slice(0, 10)).slice(0, 40),
      profileCompleted: profile.profileCompleted,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(25)));
    return snap.docs.map((d) => d.data() as Address);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserAddress(uid: string, addr: Address): Promise<void> {
  const path = `users/${uid}/addresses/${safeId(addr.id)}`;
  try {
    await setDoc(doc(db, `users/${uid}/addresses`, safeId(addr.id)), {
      ...addr,
      ownerUid: uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${safeId(addressId)}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/addresses`, safeId(addressId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  const path = `users/${uid}/wishlist`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => String(d.data().productId || d.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function setWishlistItem(
  uid: string,
  productId: string,
  saved: boolean
): Promise<void> {
  const path = `users/${uid}/wishlist/${safeId(productId)}`;
  try {
    if (saved) {
      await setDoc(doc(db, `users/${uid}/wishlist`, safeId(productId)), {
        productId: safeId(productId),
        savedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, `users/${uid}/wishlist`, safeId(productId)));
    }
  } catch (err) {
    handleFirestoreError(err, saved ? OperationType.WRITE : OperationType.DELETE, path);
  }
}

export async function fetchUserCart(uid: string): Promise<CartItem[]> {
  const path = `users/${uid}/cart`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as CartItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCartItem(uid: string, item: CartItem): Promise<void> {
  const key = safeId(`${item.productId}_${item.size}`);
  const path = `users/${uid}/cart/${key}`;
  try {
    await setDoc(doc(db, `users/${uid}/cart`, key), item);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCartItem(uid: string, productId: string, size: string): Promise<void> {
  const key = safeId(`${productId}_${size}`);
  const path = `users/${uid}/cart/${key}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/cart`, key));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchOrdersForCustomer(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('customerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          ...(raw as unknown as Order),
          createdAt: toIso(raw.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          ...(raw as unknown as Order),
          createdAt: toIso(raw.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createOrderDoc(order: Order): Promise<void> {
  const path = `orders/${safeId(order.id)}`;
  try {
    await setDoc(doc(db, 'orders', safeId(order.id)), {
      ...order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateOrderDoc(
  orderId: string,
  patch: Partial<Order>
): Promise<void> {
  const path = `orders/${safeId(orderId)}`;
  try {
    const safePatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined) safePatch.status = patch.status;
    if (patch.paymentStatus !== undefined) safePatch.paymentStatus = patch.paymentStatus;
    if (patch.timeline !== undefined) safePatch.timeline = patch.timeline;
    if (patch.courierName !== undefined) safePatch.courierName = patch.courierName;
    if (patch.trackingNumber !== undefined) safePatch.trackingNumber = patch.trackingNumber;
    await updateDoc(doc(db, 'orders', safeId(orderId)), safePatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordInventoryMovementDoc(mv: InventoryMovement): Promise<void> {
  const path = `inventoryMovements/${safeId(mv.id)}`;
  try {
    await setDoc(doc(db, 'inventoryMovements', safeId(mv.id)), {
      productId: mv.productId,
      productName: mv.productName.slice(0, 140),
      sku: mv.sku.slice(0, 64),
      size: mv.size,
      delta: mv.delta,
      newStock: mv.newStock,
      reason: mv.reason.slice(0, 180),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchInventoryMovementsAdmin(): Promise<InventoryMovement[]> {
  const path = 'inventoryMovements';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        productId: String(raw.productId || ''),
        productName: String(raw.productName || ''),
        sku: String(raw.sku || ''),
        size: raw.size as InventoryMovement['size'],
        delta: Number(raw.delta || 0),
        newStock: Number(raw.newStock || 0),
        reason: String(raw.reason || ''),
        timestamp: toIso(raw.createdAt).slice(0, 16).replace('T', ' '),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createReturnRequestDoc(
  req: ReturnRequest,
  customerId: string
): Promise<void> {
  const path = `returnRequests/${safeId(req.id)}`;
  try {
    await setDoc(doc(db, 'returnRequests', safeId(req.id)), {
      orderId: safeId(req.orderId),
      customerId,
      productName: req.productName.slice(0, 140),
      reason: req.reason.slice(0, 240),
      status: 'Requested',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchAllReviews(): Promise<ProductReview[]> {
  const path = 'reviews';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d): ProductReview => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: String(raw.id || d.id),
          productId: String(raw.productId || ''),
          productName: String(raw.productName || ''),
          ownerUid: String(raw.ownerUid || ''),
          authorName: String(raw.authorName || 'Verified Client'),
          rating: Number(raw.rating || 5),
          title: String(raw.title || ''),
          body: String(raw.body || ''),
          fitFeedback:
            raw.fitFeedback === 'Runs Small' ||
            raw.fitFeedback === 'True to Size' ||
            raw.fitFeedback === 'Runs Large'
              ? raw.fitFeedback
              : '',
          verifiedPurchase: Boolean(raw.verifiedPurchase),
          createdAt: toIso(raw.createdAt),
          updatedAt: toIso(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveReviewDoc(
  review: ProductReview,
  isUpdate: boolean
): Promise<void> {
  const id = safeId(review.id);
  const path = `reviews/${id}`;
  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'reviews', id), {
        authorName: review.authorName.slice(0, 80),
        rating: Math.min(5, Math.max(1, Math.round(review.rating))),
        title: review.title.slice(0, 100),
        body: review.body.slice(0, 1000),
        fitFeedback: review.fitFeedback,
        verifiedPurchase: review.verifiedPurchase,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'reviews', id), {
        id,
        productId: review.productId.slice(0, 128),
        productName: review.productName.slice(0, 140),
        ownerUid: review.ownerUid,
        authorName: review.authorName.slice(0, 80),
        rating: Math.min(5, Math.max(1, Math.round(review.rating))),
        title: review.title.slice(0, 100),
        body: review.body.slice(0, 1000),
        fitFeedback: review.fitFeedback,
        verifiedPurchase: review.verifiedPurchase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteReviewDoc(reviewId: string): Promise<void> {
  const id = safeId(reviewId);
  const path = `reviews/${id}`;
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export const normalizeCouponCode = (raw: string): string =>
  raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);

const mapCouponDoc = (code: string, raw: Record<string, unknown>): Coupon => ({
  code: String(raw.code || code).toUpperCase(),
  type: raw.type === 'flat' ? 'flat' : 'percent',
  value: Number(raw.value || 0),
  minOrder: Number(raw.minOrder || 0),
  active: raw.active !== false,
  used: Boolean(raw.used),
  usedByUid: raw.usedByUid ? String(raw.usedByUid) : undefined,
  usedByName: raw.usedByName ? String(raw.usedByName) : undefined,
  usedByEmail: raw.usedByEmail ? String(raw.usedByEmail) : undefined,
  usedOrderId: raw.usedOrderId ? String(raw.usedOrderId) : undefined,
  usedAt: raw.usedAt ? toIso(raw.usedAt) : undefined,
  createdAt: toIso(raw.createdAt),
});

export async function fetchAllCouponsAdmin(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => mapCouponDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function lookupCouponByCode(rawCode: string): Promise<Coupon | null> {
  const code = normalizeCouponCode(rawCode);
  if (code.length < 3) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) return null;
    return mapCouponDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    console.warn('Coupon lookup error:', err);
    return null;
  }
}

export async function createCouponDoc(coupon: {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
}): Promise<Coupon> {
  const code = normalizeCouponCode(coupon.code);
  const path = `coupons/${code}`;
  const cleanValue =
    coupon.type === 'percent'
      ? Math.min(95, Math.max(1, Math.round(coupon.value)))
      : Math.min(100000, Math.max(1, Math.round(coupon.value)));
  const cleanMin = Math.min(500000, Math.max(0, Math.round(coupon.minOrder)));
  try {
    await setDoc(doc(db, 'coupons', code), {
      code,
      type: coupon.type,
      value: cleanValue,
      minOrder: cleanMin,
      active: true,
      used: false,
      createdAt: serverTimestamp(),
    });
    return {
      code,
      type: coupon.type,
      value: cleanValue,
      minOrder: cleanMin,
      active: true,
      used: false,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCouponActiveDoc(code: string, active: boolean): Promise<void> {
  const norm = normalizeCouponCode(code);
  const path = `coupons/${norm}`;
  try {
    await updateDoc(doc(db, 'coupons', norm), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function redeemCouponDoc(
  rawCode: string,
  payload: {
    usedByUid: string;
    usedByName: string;
    usedByEmail: string;
    usedOrderId: string;
  }
): Promise<void> {
  const code = normalizeCouponCode(rawCode);
  const path = `coupons/${code}`;
  try {
    await updateDoc(doc(db, 'coupons', code), {
      used: true,
      usedByUid: payload.usedByUid,
      usedByName: payload.usedByName.slice(0, 100) || 'Customer',
      usedByEmail: payload.usedByEmail.slice(0, 160),
      usedOrderId: payload.usedOrderId.slice(0, 64),
      usedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCouponDoc(rawCode: string): Promise<void> {
  const code = normalizeCouponCode(rawCode);
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

