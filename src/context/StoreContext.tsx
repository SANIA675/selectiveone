import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
} from 'firebase/auth';
import {
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_MOVEMENTS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_RAIL_SETTINGS,
  SEED_STORE_SETTINGS,
  SEED_USER,
} from '../data/seed';
import { ADMIN_EMAIL, auth, googleProvider, testConnection } from '../firebase';
import {
  createCouponDoc,
  createOrderDoc,
  createReturnRequestDoc,
  deleteBrandDoc,
  deleteCartItem,
  deleteCategoryDoc,
  deleteCouponDoc,
  deleteProductDoc,
  deleteReviewDoc,
  deleteUserAddress,
  fetchAllCouponsAdmin,
  fetchAllOrdersAdmin,
  fetchAllReviews,
  fetchInventoryMovementsAdmin,
  fetchOrdersForCustomer,
  fetchPublicCatalog,
  fetchUserAddresses,
  fetchUserCart,
  fetchUserProfile,
  fetchUserWishlist,
  lookupCouponByCode,
  normalizeCouponCode,
  recordInventoryMovementDoc,
  redeemCouponDoc,
  saveBrandDoc,
  saveCartItem,
  saveCategoryDoc,
  saveConfigDoc,
  saveProductDoc,
  saveReviewDoc,
  saveUserAddress,
  saveUserProfile,
  seedCatalogToFirestore,
  setWishlistItem,
  updateCouponActiveDoc,
  updateOrderDoc,
} from '../services/firestoreSync';
import {
  Address,
  Brand,
  CartItem,
  Category,
  CategorySlug,
  Coupon,
  InventoryMovement,
  Order,
  OrderStatus,
  Product,
  ProductReview,
  RailSettings,
  ReturnRequest,
  RouteView,
  ShopSortOption,
  SizeCode,
  StoreNotification,
  StoreSettings,
  UserProfile,
} from '../types/store';

const STORAGE_KEY = 'selective_one_store_v4';

interface PersistedState {
  brands: Brand[];
  categories: Category[];
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  addresses: Address[];
  orders: Order[];
  returns: ReturnRequest[];
  notifications: StoreNotification[];
  movements: InventoryMovement[];
  user: UserProfile;
  railSettings: RailSettings;
  storeSettings: StoreSettings;
  recentSearches: string[];
}

interface StoreContextValue extends PersistedState {
  route: RouteView;
  authReady: boolean;
  dbConnected: boolean;
  dbHasCatalog: boolean;
  reviews: ProductReview[];
  coupons: Coupon[];
  selectedProductId: string | null;
  activeCategory: CategorySlug | 'all';
  activeBrandId: string | 'all';
  shopSort: ShopSortOption;
  searchQuery: string;
  cartOpen: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  checkoutOpen: boolean;
  authModalOpen: boolean;
  sizeGuideModalOpen: boolean;
  activeInvoiceOrder: Order | null;
  toastMessage: string | null;

  cartCount: number;
  cartSubtotal: number;
  cartShipping: number;
  cartTax: number;
  cartTotal: number;
  railProducts: Product[];

  navigate: (
    view: RouteView,
    opts?: {
      productId?: string;
      category?: CategorySlug | 'all';
      brandId?: string | 'all';
      query?: string;
      sort?: ShopSortOption;
    }
  ) => void;
  setCartOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setCheckoutOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  setSizeGuideModalOpen: (open: boolean) => void;
  setActiveInvoiceOrder: (order: Order | null) => void;
  setActiveCategory: (cat: CategorySlug | 'all') => void;
  setActiveBrandId: (brandId: string | 'all') => void;
  setShopSort: (sort: ShopSortOption) => void;
  setSearchQuery: (q: string) => void;
  addRecentSearch: (q: string) => void;
  showToast: (msg: string) => void;

  addToCart: (product: Product, size: SizeCode, openDrawer?: boolean) => boolean;
  removeFromCart: (productId: string, size: SizeCode) => void;
  updateCartQuantity: (productId: string, size: SizeCode, quantity: number) => void;
  clearCart: () => void;

  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  signInWithGoogle: () => Promise<void>;
  signInWithGoogleDemo: (name: string, email: string) => void;
  completeUserProfile: (fullName: string, mobile: string) => void;
  signOut: () => Promise<void>;

  saveAddress: (addr: Omit<Address, 'id'> & { id?: string }) => Address;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  placeOrder: (params: {
    address: Address;
    paymentMethod: Order['paymentMethod'];
    discountAmount?: number;
    couponCode?: string;
  }) => { ok: boolean; order?: Order; error?: string };

  validateCoupon: (
    rawCode: string,
    subtotal: number
  ) => Promise<{ ok: boolean; coupon?: Coupon; discount?: number; error?: string }>;
  redeemCoupon: (
    code: string,
    orderId: string,
    customerName: string
  ) => Promise<{ ok: boolean; error?: string }>;

  requestReturn: (orderId: string, productName: string, reason: string) => void;
  markNotificationsRead: (audience?: 'customer' | 'admin') => void;
  submitReview: (params: {
    productId: string;
    productName: string;
    rating: number;
    title: string;
    body: string;
    fitFeedback: ProductReview['fitFeedback'];
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteReview: (reviewId: string) => Promise<void>;
  getProductRating: (productId: string) => { average: number; count: number };

  // Admin operations
  syncSeedCatalogToCloud: () => Promise<void>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    note?: string,
    courierName?: string,
    trackingNumber?: string
  ) => void;
  adjustStock: (productId: string, size: SizeCode, delta: number, reason: string) => void;
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  toggleProductOnRail: (productId: string) => void;
  reorderRailProduct: (productId: string, direction: 'up' | 'down') => void;
  updateRailSettings: (patch: Partial<RailSettings>) => void;
  upsertBrand: (brand: Brand) => void;
  toggleBrandActive: (brandId: string) => void;
  deleteBrand: (brandId: string) => void;
  upsertCategory: (category: Category) => void;
  toggleCategoryActive: (categoryId: string) => void;
  deleteCategory: (categoryId: string) => void;
  reorderCategory: (categoryId: string, direction: 'up' | 'down') => void;
  createCoupon: (input: {
    code: string;
    type: 'percent' | 'flat';
    value: number;
    minOrder: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  toggleCouponActive: (code: string) => Promise<void>;
  deleteCoupon: (code: string) => Promise<void>;
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  resetDemoStore: () => void;
}

const initialCart: CartItem[] = [
  {
    productId: SEED_PRODUCTS[0].id,
    name: SEED_PRODUCTS[0].name,
    brandName: SEED_PRODUCTS[0].brandName,
    colorName: SEED_PRODUCTS[0].colorName,
    colorHex: SEED_PRODUCTS[0].colorHex,
    size: 'L',
    price: SEED_PRODUCTS[0].price,
    originalPrice: SEED_PRODUCTS[0].originalPrice,
    quantity: 1,
    image: SEED_PRODUCTS[0].image,
    sku: `${SEED_PRODUCTS[0].sku}-L`,
  },
];

const getInitialState = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const hasLegacyAsset = parsed.products?.some((p) => p.image?.startsWith('/assets/aistudio/'));
      const railCount = parsed.products?.filter((p) => p.active && p.onRail).length ?? 0;
      const hasAllSeed = SEED_PRODUCTS.filter((sp) => sp.onRail).every((sp) =>
        parsed.products?.some((p) => p.id === sp.id)
      );
      if (
        !hasLegacyAsset &&
        railCount > 0 &&
        hasAllSeed &&
        parsed.products &&
        parsed.products.length > 0 &&
        parsed.brands &&
        parsed.brands.length > 0
      ) {
        return {
          brands: parsed.brands,
          categories:
            parsed.categories && parsed.categories.length > 0
              ? parsed.categories.map((cat) => {
                  const seedMatch = SEED_CATEGORIES.find((sc) => sc.slug === cat.slug || sc.id === cat.id);
                  return {
                    ...cat,
                    filters: Array.isArray(cat.filters) ? cat.filters : seedMatch?.filters ?? [],
                  };
                })
              : SEED_CATEGORIES,
          products: parsed.products,
          cart: parsed.cart ?? initialCart,
          wishlist: parsed.wishlist ?? [],
          recentlyViewed: parsed.recentlyViewed ?? [SEED_PRODUCTS[0].id],
          addresses: [],
          orders: [],
          returns: [],
          notifications: [],
          movements: parsed.movements ?? SEED_MOVEMENTS,
          user: SEED_USER,
          railSettings: parsed.railSettings ?? SEED_RAIL_SETTINGS,
          storeSettings: { ...SEED_STORE_SETTINGS, ...(parsed.storeSettings ?? {}) },
          recentSearches: parsed.recentSearches ?? ['Lacoste Oxford', 'Armani Exchange', 'Aston Martin Polo'],
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    brands: SEED_BRANDS,
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    cart: initialCart,
    wishlist: [],
    recentlyViewed: ['p-drop01-bone'],
    addresses: [],
    orders: [],
    returns: [],
    notifications: [],
    movements: SEED_MOVEMENTS,
    user: SEED_USER,
    railSettings: SEED_RAIL_SETTINGS,
    storeSettings: SEED_STORE_SETTINGS,
    recentSearches: ['Lacoste Oxford', 'Armani Exchange', 'Aston Martin Polo'],
  };
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(getInitialState);
  const [authReady, setAuthReady] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [dbHasCatalog, setDbHasCatalog] = useState(false);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [route, setRoute] = useState<RouteView>(() =>
    window.location.hash === '#/admin' ? 'admin' : 'home'
  );
  const [selectedProductId, setSelectedProductId] = useState<string | null>(SEED_PRODUCTS[0].id);
  const [activeCategory, setActiveCategory] = useState<CategorySlug | 'all'>('all');
  const [activeBrandId, setActiveBrandId] = useState<string | 'all'>('all');
  const [shopSort, setShopSort] = useState<ShopSortOption>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [sizeGuideModalOpen, setSizeGuideModalOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // 1. Validate Firestore connectivity + load public catalogue once on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const connected = await testConnection();
      if (!active) return;
      setDbConnected(connected);
      if (!connected) return;
      try {
        const [catalog, remoteReviews] = await Promise.all([
          fetchPublicCatalog(),
          fetchAllReviews(),
        ]);
        if (!active) return;
        setReviews(remoteReviews);
        if (catalog.products.length > 0 || catalog.categories.length > 0) {
          const seedRailIds = SEED_PRODUCTS.filter((sp) => sp.onRail).map((sp) => sp.id);
          const hasFullSeedInDb = seedRailIds.every((id) =>
            catalog.products.some((p) => p.id === id)
          );
          if (hasFullSeedInDb) setDbHasCatalog(true);

          setState((prev) => {
            const mergeById = <T extends { id: string }>(remote: T[], fallback: T[]): T[] => {
              const seen = new Set(remote.map((item) => item.id));
              return [...remote, ...fallback.filter((item) => !seen.has(item.id))];
            };
            const hasFullBrandsInDb = SEED_BRANDS.every((sb) =>
              catalog.brands.some((b) => b.id === sb.id)
            );
            const hasFullCategoriesInDb = SEED_CATEGORIES.every((sc) =>
              catalog.categories.some((c) => c.id === sc.id)
            );
            return {
              ...prev,
              products:
                catalog.products.length > 0
                  ? hasFullSeedInDb
                    ? catalog.products
                    : mergeById(catalog.products, SEED_PRODUCTS)
                  : prev.products,
              brands:
                catalog.brands.length > 0
                  ? hasFullBrandsInDb
                    ? catalog.brands
                    : mergeById(catalog.brands, SEED_BRANDS)
                  : prev.brands,
              categories:
                catalog.categories.length > 0
                  ? (hasFullCategoriesInDb
                      ? catalog.categories
                      : mergeById(catalog.categories, SEED_CATEGORIES)
                    ).map((cat) => {
                      const seedMatch = SEED_CATEGORIES.find(
                        (sc) => sc.slug === cat.slug || sc.id === cat.id
                      );
                      return {
                        ...cat,
                        filters: Array.isArray(cat.filters) ? cat.filters : seedMatch?.filters ?? [],
                      };
                    })
                  : prev.categories,
              railSettings: catalog.railSettings ?? prev.railSettings,
              storeSettings: catalog.storeSettings
                ? { ...SEED_STORE_SETTINGS, ...prev.storeSettings, ...catalog.storeSettings }
                : prev.storeSettings,
            };
          });
        }
      } catch (err) {
        console.warn('Public catalog read skipped:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // 2. Real Firebase Google Auth Readiness Gate + redirect recovery + user data hydration
  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          showToast('Signed in with Google.');
        }
      })
      .catch((err: unknown) => {
        const code = (err as { code?: string })?.code || '';
        console.error('Google Sign-In redirect error:', err);
        if (code === 'auth/unauthorized-domain') {
          showToast(
            `Domain ${window.location.hostname} is not authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
          );
        } else if (code) {
          showToast(`Google Sign-In failed (${code}).`);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setAuthReady(true);
      if (!fbUser) {
        setCoupons([]);
        setState((prev) => ({
          ...prev,
          user: SEED_USER,
          orders: [],
          addresses: [],
          returns: [],
          notifications: [],
        }));
        return;
      }

      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Client';
      const email = fbUser.email || '';
      const isAdmin = email === ADMIN_EMAIL && fbUser.emailVerified === true;
      const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() || '')
        .join('');

      try {
        const remoteProfile = await fetchUserProfile(fbUser.uid);
        if (!remoteProfile && fbUser.emailVerified) {
          await saveUserProfile(fbUser.uid, {
            fullName: displayName,
            email,
            mobile: '',
            avatarInitials: initials || 'SO',
            registeredAt: new Date().toISOString().slice(0, 10),
            profileCompleted: false,
          });
        }

        const [
          remoteAddresses,
          remoteWishlist,
          remoteCart,
          remoteOrders,
          remoteMovements,
          remoteCoupons,
        ] = await Promise.all([
          fetchUserAddresses(fbUser.uid).catch(() => []),
          fetchUserWishlist(fbUser.uid).catch(() => []),
          fetchUserCart(fbUser.uid).catch(() => []),
          isAdmin
            ? fetchAllOrdersAdmin().catch(() => [])
            : fetchOrdersForCustomer(fbUser.uid).catch(() => []),
          isAdmin ? fetchInventoryMovementsAdmin().catch(() => []) : Promise.resolve([]),
          isAdmin ? fetchAllCouponsAdmin().catch(() => []) : Promise.resolve([]),
        ]);

        setCoupons(remoteCoupons);
        setState((prev) => ({
          ...prev,
          user: {
            id: fbUser.uid,
            fullName: remoteProfile?.fullName || displayName,
            email: remoteProfile?.email || email,
            mobile: remoteProfile?.mobile || '',
            avatarInitials: remoteProfile?.avatarInitials || initials || 'SO',
            registeredAt: remoteProfile?.registeredAt || new Date().toISOString().slice(0, 10),
            profileCompleted: Boolean(remoteProfile?.profileCompleted),
            isSignedIn: true,
            isAdmin,
            emailVerified: fbUser.emailVerified,
          },
          addresses: remoteAddresses,
          wishlist: remoteWishlist.length > 0 ? remoteWishlist : prev.wishlist,
          cart: remoteCart.length > 0 ? remoteCart : prev.cart,
          orders: remoteOrders,
          movements: remoteMovements.length > 0 ? remoteMovements : prev.movements,
        }));
      } catch (err) {
        console.error('Error hydrating user records:', err);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#/admin') setRoute('admin');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const showToast = (msg: string) => setToastMessage(msg);

  useEffect(() => {
    if (!toastMessage) return;
    const ms = toastMessage.length > 55 ? 6500 : 2800;
    const t = window.setTimeout(() => setToastMessage(null), ms);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const navigate: StoreContextValue['navigate'] = (view, opts) => {
    setMenuOpen(false);
    setSearchOpen(false);
    if (opts?.productId) {
      setSelectedProductId(opts.productId);
      setState((prev) => ({
        ...prev,
        recentlyViewed: [
          opts.productId!,
          ...prev.recentlyViewed.filter((id) => id !== opts.productId),
        ].slice(0, 8),
      }));
    }
    if (opts?.category !== undefined) setActiveCategory(opts.category);
    if (opts?.brandId !== undefined) setActiveBrandId(opts.brandId);
    if (opts?.query !== undefined) setSearchQuery(opts.query);
    if (opts?.sort !== undefined) setShopSort(opts.sort);
    const safeView: RouteView =
      view === 'lookbook' || view === 'story' || view === 'size-guide' ? 'home' : view;
    setRoute(safeView);
    if (safeView === 'admin') {
      window.location.hash = '#/admin';
    } else if (window.location.hash === '#/admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
  };

  const addRecentSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      recentSearches: [
        trimmed,
        ...prev.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 6),
    }));
  };

  const cartCount = useMemo(
    () => state.cart.reduce((sum, item) => sum + item.quantity, 0),
    [state.cart]
  );
  const cartSubtotal = useMemo(
    () => state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [state.cart]
  );
  const cartShipping = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= state.storeSettings.freeShippingThreshold
      ? 0
      : state.storeSettings.shippingFee;
  }, [cartSubtotal, state.storeSettings]);
  const cartTax = useMemo(() => {
    const r = state.storeSettings.taxRatePercent;
    return Math.round((cartSubtotal * r) / (100 + r));
  }, [cartSubtotal, state.storeSettings.taxRatePercent]);
  const cartTotal = cartSubtotal + cartShipping;

  const railProducts = useMemo(
    () =>
      [...state.products]
        .filter((p) => p.active && p.onRail)
        .sort((a, b) => a.railOrder - b.railOrder),
    [state.products]
  );

  const addToCart = (product: Product, size: SizeCode, openDrawer = true) => {
    const variant = product.variants.find((v) => v.size === size);
    if (!variant || variant.stock <= 0) {
      showToast(`Size ${size} is currently sold out.`);
      return false;
    }
    let added = true;
    let nextItem: CartItem | null = null;
    setState((prev) => {
      const existing = prev.cart.find((i) => i.productId === product.id && i.size === size);
      if (existing) {
        if (existing.quantity + 1 > variant.stock) {
          added = false;
          return prev;
        }
        nextItem = { ...existing, quantity: existing.quantity + 1 };
        return {
          ...prev,
          cart: prev.cart.map((i) =>
            i.productId === product.id && i.size === size ? nextItem! : i
          ),
        };
      }
      nextItem = {
        productId: product.id,
        name: product.name,
        brandName: product.brandName,
        colorName: product.colorName,
        colorHex: product.colorHex,
        size,
        price: product.price,
        originalPrice: product.originalPrice,
        quantity: 1,
        image: product.image,
        sku: variant.sku,
      };
      return { ...prev, cart: [...prev.cart, nextItem] };
    });
    if (!added) {
      showToast(`Only ${variant.stock} left in size ${size}.`);
      return false;
    }
    if (auth.currentUser?.uid && auth.currentUser.emailVerified && nextItem) {
      saveCartItem(auth.currentUser.uid, nextItem).catch(() => {});
    }
    showToast(`Added ${product.name} (${size}) to bag.`);
    if (openDrawer) setCartOpen(true);
    return true;
  };

  const removeFromCart = (productId: string, size: SizeCode) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((i) => !(i.productId === productId && i.size === size)),
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      deleteCartItem(auth.currentUser.uid, productId, size).catch(() => {});
    }
  };

  const updateCartQuantity = (productId: string, size: SizeCode, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, size);
      return;
    }
    const product = state.products.find((p) => p.id === productId);
    const variant = product?.variants.find((v) => v.size === size);
    const maxStock = variant?.stock ?? quantity;
    if (quantity > maxStock) {
      showToast(`Only ${maxStock} pieces available in size ${size}.`);
      return;
    }
    let updatedItem: CartItem | null = null;
    setState((prev) => ({
      ...prev,
      cart: prev.cart.map((i) => {
        if (i.productId === productId && i.size === size) {
          updatedItem = { ...i, quantity };
          return updatedItem;
        }
        return i;
      }),
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified && updatedItem) {
      saveCartItem(auth.currentUser.uid, updatedItem).catch(() => {});
    }
  };

  const clearCart = () => setState((prev) => ({ ...prev, cart: [] }));

  const toggleWishlist = (productId: string) => {
    const exists = state.wishlist.includes(productId);
    setState((prev) => ({
      ...prev,
      wishlist: exists
        ? prev.wishlist.filter((id) => id !== productId)
        : [productId, ...prev.wishlist],
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      setWishlistItem(auth.currentUser.uid, productId, !exists).catch(() => {});
    }
    showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
  };

  const isWishlisted = (productId: string) => state.wishlist.includes(productId);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      console.error('Google Sign-In failed:', err);
      if (code === 'auth/popup-blocked') {
        try {
          showToast('Popup blocked — redirecting to Google Sign-In…');
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          const rCode = (redirectErr as { code?: string })?.code || '';
          console.error('Google Sign-In redirect fallback failed:', redirectErr);
          showToast(
            rCode === 'auth/unauthorized-domain'
              ? `Domain ${window.location.hostname} is not authorized in Firebase Auth.`
              : `Sign-in blocked (${rCode || 'popup blocked'}).`
          );
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        showToast(
          `Domain ${window.location.hostname} is not authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Sign-in cancelled.');
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        showToast('Google Sign-In is disabled in Firebase Console.');
        return;
      }
      showToast(`Google Sign-In failed (${code || 'try again'}).`);
    }
  };

  const signInWithGoogleDemo = () => {
    void signInWithGoogle();
  };

  const completeUserProfile = (fullName: string, mobile: string) => {
    const cleanName = fullName.trim() || state.user.fullName;
    const initials = cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        fullName: cleanName,
        mobile: mobile.trim(),
        avatarInitials: initials || 'SO',
        profileCompleted: true,
      },
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      saveUserProfile(auth.currentUser.uid, {
        fullName: cleanName,
        email: auth.currentUser.email || state.user.email,
        mobile: mobile.trim(),
        avatarInitials: initials || 'SO',
        registeredAt: state.user.registeredAt,
        profileCompleted: true,
      }).catch(() => {});
    }
    setAuthModalOpen(false);
    showToast('Profile saved to cloud.');
  };

  const signOut = async () => {
    try {
      await fbSignOut(auth);
      setState((prev) => ({
        ...prev,
        user: SEED_USER,
        orders: [],
        addresses: [],
        returns: [],
        notifications: [],
        movements: [],
      }));
      if (route === 'admin') {
        setRoute('home');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      showToast('Signed out.');
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  const saveAddress = (addr: Omit<Address, 'id'> & { id?: string }): Address => {
    const saved: Address = {
      ...addr,
      id: addr.id || `addr-${Date.now().toString(36)}`,
    };
    setState((prev) => {
      const others = prev.addresses.filter((a) => a.id !== saved.id);
      const next = saved.isDefault
        ? [saved, ...others.map((a) => ({ ...a, isDefault: false }))]
        : [saved, ...others];
      if (!next.some((a) => a.isDefault)) next[0].isDefault = true;
      return { ...prev, addresses: next };
    });
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      saveUserAddress(auth.currentUser.uid, saved).catch(() => {});
    }
    showToast('Address saved.');
    return saved;
  };

  const deleteAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      addresses: prev.addresses.filter((a) => a.id !== id),
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      deleteUserAddress(auth.currentUser.uid, id).catch(() => {});
    }
  };

  const setDefaultAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    }));
    const target = state.addresses.find((a) => a.id === id);
    if (target && auth.currentUser?.uid && auth.currentUser.emailVerified) {
      saveUserAddress(auth.currentUser.uid, { ...target, isDefault: true }).catch(() => {});
    }
  };

  const placeOrder: StoreContextValue['placeOrder'] = ({
    address,
    paymentMethod,
    discountAmount = 0,
    couponCode,
  }) => {
    if (!state.user.isSignedIn || !auth.currentUser) {
      return { ok: false, error: 'Please sign in with Google to place your order.' };
    }
    if (state.cart.length === 0) {
      return { ok: false, error: 'Your shopping bag is empty.' };
    }
    for (const item of state.cart) {
      const prod = state.products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.size === item.size);
      if (!prod || !variant || variant.stock < item.quantity) {
        return {
          ok: false,
          error: `Insufficient stock for ${item.name} (Size ${item.size}).`,
        };
      }
    }

    const now = new Date();
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const seq = String(Date.now()).slice(-4);
    const orderId = `SO-${dateStamp}-${seq}`;
    const invoiceNumber = `INV-2627-${seq}`;

    const subtotal = state.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const shipping =
      subtotal - discountAmount >= state.storeSettings.freeShippingThreshold
        ? 0
        : state.storeSettings.shippingFee;
    const total = Math.max(0, subtotal - discountAmount + shipping);
    const taxRate = state.storeSettings.taxRatePercent;
    const taxAmount = Math.round(((subtotal - discountAmount) * taxRate) / (100 + taxRate));

    const deliveryDate = new Date(now.getTime() + 4 * 86400000);
    const estimatedDelivery = deliveryDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const fbUid = auth.currentUser?.uid;
    const newOrder: Order = {
      id: orderId,
      invoiceNumber,
      customerId: fbUid || state.user.id,
      customerName: address.fullName,
      customerEmail: auth.currentUser?.email || state.user.email || 'guest@selectiveone.in',
      customerMobile: `+91 ${address.mobile}`,
      address,
      items: state.cart.map((i) => ({
        productId: i.productId,
        brandName: i.brandName,
        name: i.name,
        sku: i.sku,
        size: i.size,
        colorName: i.colorName,
        quantity: i.quantity,
        unitPrice: i.price,
        discount: 0,
        image: i.image,
      })),
      subtotal,
      discount: discountAmount,
      ...(couponCode ? { couponCode } : {}),
      shipping,
      taxAmount,
      taxRatePercent: taxRate,
      total,
      paymentMethod,
      paymentReference: `pay_test_${Date.now().toString(36)}`,
      paymentStatus: 'Paid',
      status: 'Confirmed',
      estimatedDelivery,
      createdAt: now.toISOString(),
      timeline: [
        {
          status: 'Confirmed',
          timestamp: now.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          note: `Payment verified in ${paymentMethod} mode and invoice generated.`,
        },
      ],
    };

    const newMovements: InventoryMovement[] = [];
    const updatedProducts = state.products.map((prod) => {
      const matchingItems = state.cart.filter((i) => i.productId === prod.id);
      if (matchingItems.length === 0) return prod;
      return {
        ...prod,
        variants: prod.variants.map((v) => {
          const item = matchingItems.find((i) => i.size === v.size);
          if (!item) return v;
          const nextStock = Math.max(0, v.stock - item.quantity);
          newMovements.push({
            id: `mv-${Date.now().toString(36)}-${v.sku}`,
            productId: prod.id,
            productName: `${prod.name} (${prod.colorName})`,
            sku: v.sku,
            size: v.size,
            delta: -item.quantity,
            newStock: nextStock,
            reason: `Order ${orderId}`,
            timestamp: 'Just now',
          });
          return { ...v, stock: nextStock };
        }),
      };
    });

    const clearedItems = [...state.cart];
    setState((prev) => ({
      ...prev,
      products: updatedProducts,
      orders: [newOrder, ...prev.orders],
      cart: [],
      movements: [...newMovements, ...prev.movements],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: `Order ${orderId} Confirmed`,
          body: `Invoice ${invoiceNumber} is ready to download.`,
          timestamp: 'Just now',
          read: false,
          audience: 'customer',
        },
        ...prev.notifications,
      ],
    }));

    if (fbUid && auth.currentUser?.emailVerified) {
      createOrderDoc(newOrder)
        .then(() => showToast(`Order ${orderId} saved to cloud database.`))
        .catch(() => {});
      for (const item of clearedItems) {
        deleteCartItem(fbUid, item.productId, item.size).catch(() => {});
      }
    }

    return { ok: true, order: newOrder };
  };

  const validateCoupon: StoreContextValue['validateCoupon'] = async (rawCode, subtotal) => {
    const code = normalizeCouponCode(rawCode);
    if (code.length < 3) {
      return { ok: false, error: 'Please enter a valid coupon code.' };
    }
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      return { ok: false, error: 'Sign in with Google to apply a coupon code.' };
    }
    const coupon = await lookupCouponByCode(code);
    if (!coupon) {
      return { ok: false, error: `Coupon “${code}” does not exist.` };
    }
    if (!coupon.active) {
      return { ok: false, error: `Coupon “${code}” is currently disabled.` };
    }
    if (coupon.used) {
      return {
        ok: false,
        error: `Coupon “${code}” has already been redeemed once and cannot be reused.`,
      };
    }
    if (coupon.minOrder > 0 && subtotal < coupon.minOrder) {
      return {
        ok: false,
        error: `Add ₹${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to use ${code}.`,
      };
    }
    const rawDiscount =
      coupon.type === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.round(coupon.value);
    const discount = Math.min(subtotal, Math.max(0, rawDiscount));
    return { ok: true, coupon, discount };
  };

  const redeemCoupon: StoreContextValue['redeemCoupon'] = async (
    rawCode,
    orderId,
    customerName
  ) => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      return { ok: false, error: 'Verified sign-in required to redeem coupon.' };
    }
    const code = normalizeCouponCode(rawCode);
    try {
      await redeemCouponDoc(code, {
        usedByUid: fbUser.uid,
        usedByName: customerName || state.user.fullName || fbUser.displayName || 'Customer',
        usedByEmail: fbUser.email || state.user.email || '',
        usedOrderId: orderId,
      });
      setCoupons((prev) =>
        prev.map((c) =>
          c.code === code
            ? {
                ...c,
                used: true,
                usedByUid: fbUser.uid,
                usedByName: customerName || state.user.fullName || 'Customer',
                usedByEmail: fbUser.email || state.user.email || '',
                usedOrderId: orderId,
                usedAt: new Date().toISOString(),
              }
            : c
        )
      );
      return { ok: true };
    } catch (err) {
      console.error('Coupon redeem failed:', err);
      return { ok: false, error: 'Coupon could not be redeemed — it may have already been used.' };
    }
  };

  const requestReturn = (orderId: string, productName: string, reason: string) => {
    const req: ReturnRequest = {
      id: `RET-${Date.now().toString(36).toUpperCase()}`,
      orderId,
      productName,
      reason,
      status: 'Requested',
      createdAt: new Date().toLocaleDateString('en-IN'),
    };
    setState((prev) => ({
      ...prev,
      returns: [req, ...prev.returns],
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'Return Requested',
              timeline: [
                ...o.timeline,
                { status: 'Return Requested', timestamp: 'Just now', note: reason },
              ],
            }
          : o
      ),
    }));
    if (auth.currentUser?.uid && auth.currentUser.emailVerified) {
      createReturnRequestDoc(req, auth.currentUser.uid).catch(() => {});
    }
    showToast('Return request submitted.');
  };

  const markNotificationsRead = (audience?: 'customer' | 'admin') => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !audience || n.audience === audience ? { ...n, read: true } : n
      ),
    }));
  };

  const getProductRating = (productId: string) => {
    const list = reviews.filter((r) => r.productId === productId);
    if (list.length === 0) return { average: 0, count: 0 };
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return { average: Number((sum / list.length).toFixed(1)), count: list.length };
  };

  const submitReview: StoreContextValue['submitReview'] = async ({
    productId,
    productName,
    rating,
    title,
    body,
    fitFeedback,
  }) => {
    const fbUser = auth.currentUser;
    if (!state.user.isSignedIn || !fbUser || !fbUser.emailVerified) {
      return { ok: false, error: 'Please sign in with a verified Google account to submit a review.' };
    }
    const cleanBody = body.trim();
    if (!cleanBody) {
      return { ok: false, error: 'Please share a few words about the garment.' };
    }
    const safeProduct = productId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const safeUid = fbUser.uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const reviewId = `${safeProduct}_${safeUid}`;
    const existing = reviews.find((r) => r.id === reviewId);
    const verifiedPurchase = state.orders.some(
      (o) =>
        o.customerId === fbUser.uid &&
        o.paymentStatus === 'Paid' &&
        o.items.some((i) => i.productId === productId)
    );
    const nowIso = new Date().toISOString();
    const review: ProductReview = {
      id: reviewId,
      productId,
      productName,
      ownerUid: fbUser.uid,
      authorName: state.user.fullName || fbUser.displayName || 'Client',
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      title: title.trim().slice(0, 100),
      body: cleanBody.slice(0, 1000),
      fitFeedback,
      verifiedPurchase: Boolean(existing?.verifiedPurchase || verifiedPurchase),
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    try {
      await saveReviewDoc(review, Boolean(existing));
      setReviews((prev) =>
        existing
          ? prev.map((r) => (r.id === reviewId ? review : r))
          : [review, ...prev]
      );
      showToast(existing ? 'Your review was updated.' : 'Thank you — your review is live.');
      return { ok: true };
    } catch (err) {
      console.error('Review save error:', err);
      return { ok: false, error: 'Could not save your review right now. Please try again.' };
    }
  };

  const deleteReview = async (reviewId: string) => {
    try {
      await deleteReviewDoc(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted.');
    } catch (err) {
      console.error('Review delete error:', err);
      showToast('Could not delete review.');
    }
  };

  const syncSeedCatalogToCloud = async () => {
    if (!state.user.isAdmin) {
      showToast('Sign in with your admin Google account first.');
      return;
    }
    await seedCatalogToFirestore(
      state.products,
      state.brands,
      state.categories,
      state.railSettings,
      state.storeSettings
    );
    setDbHasCatalog(true);
    showToast('Catalogue, brands & categories published live to Cloud Firestore.');
  };

  const updateOrderStatus: StoreContextValue['updateOrderStatus'] = (
    orderId,
    status,
    note,
    courierName,
    trackingNumber
  ) => {
    const stamp = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const current = state.orders.find((o) => o.id === orderId);
    const nextTimeline = current
      ? [
          ...current.timeline,
          {
            status,
            timestamp: stamp,
            note:
              note ||
              (courierName && trackingNumber
                ? `Updated to ${status} · ${courierName} (${trackingNumber})`
                : `Order status updated to ${status}.`),
          },
        ]
      : [];

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              status,
              paymentStatus: status === 'Refunded' ? 'Refunded' : o.paymentStatus,
              courierName: courierName ?? o.courierName,
              trackingNumber: trackingNumber ?? o.trackingNumber,
              timeline: nextTimeline,
            }
      ),
    }));

    if (state.user.isAdmin) {
      updateOrderDoc(orderId, {
        status,
        paymentStatus: status === 'Refunded' ? 'Refunded' : current?.paymentStatus,
        courierName: courierName ?? current?.courierName,
        trackingNumber: trackingNumber ?? current?.trackingNumber,
        timeline: nextTimeline,
      }).catch(() => {});
    }
    showToast(`Order ${orderId} → ${status}`);
  };

  const adjustStock = (productId: string, size: SizeCode, delta: number, reason: string) => {
    const target = state.products.find((p) => p.id === productId);
    if (!target) return;
    let nextStock = 0;
    let sku = '';
    const updatedProduct: Product = {
      ...target,
      variants: target.variants.map((v) => {
        if (v.size !== size) return v;
        nextStock = Math.max(0, v.stock + delta);
        sku = v.sku;
        return { ...v, stock: nextStock };
      }),
    };
    const mv: InventoryMovement = {
      id: `mv-${Date.now().toString(36)}`,
      productId,
      productName: `${target.name} (${target.colorName})`,
      sku,
      size,
      delta,
      newStock: nextStock,
      reason,
      timestamp: 'Just now',
    };
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? updatedProduct : p)),
      movements: [mv, ...prev.movements],
    }));
    if (state.user.isAdmin) {
      saveProductDoc(updatedProduct).catch(() => {});
      recordInventoryMovementDoc(mv).catch(() => {});
    }
    showToast(`Stock updated (${delta > 0 ? `+${delta}` : delta}).`);
  };

  const upsertProduct = (product: Product) => {
    setState((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
    if (state.user.isAdmin) {
      saveProductDoc(product).catch(() => {});
    }
    showToast(`Saved ${product.name}.`);
  };

  const deleteProduct = (productId: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
    }));
    if (state.user.isAdmin) {
      deleteProductDoc(productId).catch(() => {});
    }
    showToast('Product removed.');
  };

  const toggleProductOnRail = (productId: string) => {
    const target = state.products.find((p) => p.id === productId);
    if (!target) return;
    const updated = { ...target, onRail: !target.onRail };
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? updated : p)),
    }));
    if (state.user.isAdmin) {
      saveProductDoc(updated).catch(() => {});
    }
    showToast('Rail showcase updated.');
  };

  const reorderRailProduct = (productId: string, direction: 'up' | 'down') => {
    const onRail = [...state.products]
      .filter((p) => p.active && p.onRail)
      .sort((a, b) => a.railOrder - b.railOrder);
    const idx = onRail.findIndex((p) => p.id === productId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= onRail.length) return;
    [onRail[idx], onRail[swapIdx]] = [onRail[swapIdx], onRail[idx]];
    const orderMap = new Map(onRail.map((p, i) => [p.id, i]));
    const updatedProducts = state.products.map((p) =>
      orderMap.has(p.id) ? { ...p, railOrder: orderMap.get(p.id)! } : p
    );
    setState((prev) => ({ ...prev, products: updatedProducts }));
    if (state.user.isAdmin) {
      onRail.forEach((p, i) => {
        saveProductDoc({ ...p, railOrder: i }).catch(() => {});
      });
    }
  };

  const updateRailSettings = (patch: Partial<RailSettings>) => {
    const next = { ...state.railSettings, ...patch };
    setState((prev) => ({ ...prev, railSettings: next }));
    if (state.user.isAdmin) {
      saveConfigDoc('rail', next).catch(() => {});
    }
    showToast('Showcase settings saved.');
  };

  const upsertBrand = (brand: Brand) => {
    setState((prev) => {
      const exists = prev.brands.some((b) => b.id === brand.id);
      return {
        ...prev,
        brands: exists
          ? prev.brands.map((b) => (b.id === brand.id ? brand : b))
          : [...prev.brands, brand],
      };
    });
    if (state.user.isAdmin) {
      saveBrandDoc(brand).catch(() => {});
    }
    showToast(`Saved ${brand.name}.`);
  };

  const toggleBrandActive = (brandId: string) => {
    const target = state.brands.find((b) => b.id === brandId);
    if (!target) return;
    const updated = { ...target, active: !target.active };
    setState((prev) => ({
      ...prev,
      brands: prev.brands.map((b) => (b.id === brandId ? updated : b)),
    }));
    if (state.user.isAdmin) {
      saveBrandDoc(updated).catch(() => {});
    }
  };

  const deleteBrand = (brandId: string) => {
    setState((prev) => ({
      ...prev,
      brands: prev.brands.filter((b) => b.id !== brandId),
    }));
    if (state.user.isAdmin) {
      deleteBrandDoc(brandId).catch(() => {});
    }
    showToast('Brand removed.');
  };

  const upsertCategory = (category: Category) => {
    setState((prev) => {
      const exists = prev.categories.some((c) => c.id === category.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === category.id ? category : c))
          : [...prev.categories, category],
      };
    });
    if (state.user.isAdmin) {
      saveCategoryDoc(category).catch(() => {});
    }
    showToast(`Saved category ${category.name}.`);
  };

  const toggleCategoryActive = (categoryId: string) => {
    const target = state.categories.find((c) => c.id === categoryId);
    if (!target) return;
    const updated = { ...target, active: !target.active };
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === categoryId ? updated : c)),
    }));
    if (state.user.isAdmin) {
      saveCategoryDoc(updated).catch(() => {});
    }
  };

  const deleteCategory = (categoryId: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories
        .filter((c) => c.id !== categoryId)
        .map((c, idx) => ({ ...c, order: idx })),
    }));
    if (state.user.isAdmin) {
      deleteCategoryDoc(categoryId).catch(() => {});
    }
    showToast('Category removed.');
  };

  const reorderCategory = (categoryId: string, direction: 'up' | 'down') => {
    const sorted = [...state.categories].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((c) => c.id === categoryId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;
    [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
    const normalized = sorted.map((c, i) => ({ ...c, order: i }));
    setState((prev) => ({ ...prev, categories: normalized }));
    if (state.user.isAdmin) {
      normalized.forEach((c) => {
        saveCategoryDoc(c).catch(() => {});
      });
    }
  };

  const updateStoreSettings = (patch: Partial<StoreSettings>) => {
    const next = { ...state.storeSettings, ...patch };
    setState((prev) => ({ ...prev, storeSettings: next }));
    if (state.user.isAdmin) {
      saveConfigDoc('settings', next).catch(() => {});
    }
    showToast('Store settings saved.');
  };

  const createCoupon: StoreContextValue['createCoupon'] = async (input) => {
    if (!state.user.isAdmin) {
      return { ok: false, error: 'Admin sign-in required.' };
    }
    const code = normalizeCouponCode(input.code);
    if (code.length < 3) {
      return { ok: false, error: 'Coupon code must be at least 3 letters/numbers.' };
    }
    if (coupons.some((c) => c.code === code)) {
      return { ok: false, error: `Coupon “${code}” already exists.` };
    }
    const value = Number(input.value) || 0;
    if (value <= 0) {
      return { ok: false, error: 'Enter a discount value greater than 0.' };
    }
    if (input.type === 'percent' && value > 95) {
      return { ok: false, error: 'Percentage discount cannot exceed 95%.' };
    }
    try {
      const created = await createCouponDoc({
        code,
        type: input.type,
        value,
        minOrder: Number(input.minOrder) || 0,
      });
      setCoupons((prev) => [created, ...prev.filter((c) => c.code !== created.code)]);
      showToast(`One-time coupon ${created.code} created.`);
      return { ok: true };
    } catch (err) {
      console.error('Create coupon error:', err);
      return { ok: false, error: 'Could not save coupon to cloud database.' };
    }
  };

  const toggleCouponActive = async (code: string) => {
    const target = coupons.find((c) => c.code === code);
    if (!target || target.used || !state.user.isAdmin) return;
    const next = !target.active;
    setCoupons((prev) => prev.map((c) => (c.code === code ? { ...c, active: next } : c)));
    try {
      await updateCouponActiveDoc(code, next);
      showToast(`${code} ${next ? 'activated' : 'disabled'}.`);
    } catch {
      showToast('Failed to update coupon status.');
    }
  };

  const deleteCoupon = async (code: string) => {
    if (!state.user.isAdmin) return;
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    try {
      await deleteCouponDoc(code);
      showToast(`Coupon ${code} deleted.`);
    } catch {
      showToast('Failed to delete coupon.');
    }
  };

  const resetDemoStore = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(getInitialState());
    showToast('Local storefront cache reset.');
  };

  return (
    <StoreContext.Provider
      value={{
        ...state,
        route,
        authReady,
        dbConnected,
        dbHasCatalog,
        reviews,
        coupons,
        selectedProductId,
        activeCategory,
        activeBrandId,
        shopSort,
        searchQuery,
        cartOpen,
        menuOpen,
        searchOpen,
        checkoutOpen,
        authModalOpen,
        sizeGuideModalOpen,
        activeInvoiceOrder,
        toastMessage,
        cartCount,
        cartSubtotal,
        cartShipping,
        cartTax,
        cartTotal,
        railProducts,
        navigate,
        setCartOpen,
        setMenuOpen,
        setSearchOpen,
        setCheckoutOpen,
        setAuthModalOpen,
        setSizeGuideModalOpen,
        setActiveInvoiceOrder,
        setActiveCategory,
        setActiveBrandId,
        setShopSort,
        setSearchQuery,
        addRecentSearch,
        showToast,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleWishlist,
        isWishlisted,
        signInWithGoogle,
        signInWithGoogleDemo,
        completeUserProfile,
        signOut,
        saveAddress,
        deleteAddress,
        setDefaultAddress,
        placeOrder,
        validateCoupon,
        redeemCoupon,
        requestReturn,
        markNotificationsRead,
        submitReview,
        deleteReview,
        getProductRating,
        syncSeedCatalogToCloud,
        updateOrderStatus,
        adjustStock,
        upsertProduct,
        deleteProduct,
        toggleProductOnRail,
        reorderRailProduct,
        updateRailSettings,
        upsertBrand,
        toggleBrandActive,
        deleteBrand,
        upsertCategory,
        toggleCategoryActive,
        deleteCategory,
        reorderCategory,
        createCoupon,
        toggleCouponActive,
        deleteCoupon,
        updateStoreSettings,
        resetDemoStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};
