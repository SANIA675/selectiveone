import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Tag,
  Ticket,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getSizesForCategory, isBottomsCategory } from '../data/seed';
import { Brand, Category, CategoryIconKey, CategorySlug, OrderStatus, Product, SizeCode } from '../types/store';
import {
  buildWhatsAppUrl,
  csvSafeCell,
  isSafeImageUrl,
  knockoutWhiteToHangerPng,
  normalizeInstagramUrl,
  prepareHangerCutout,
  readAndResizeImageFile,
} from '../utils/security';
import { CategoryGarmentIcon } from './Icons';

const ICON_PRESETS: { key: CategoryIconKey; label: string }[] = [
  { key: 't-shirts', label: 'Tee' },
  { key: 'shirts', label: 'Shirt' },
  { key: 'polos', label: 'Polo' },
  { key: 'hoodies', label: 'Hoodie' },
  { key: 'outerwear', label: 'Outerwear' },
  { key: 'bottoms', label: 'Bottoms' },
  { key: 'accessories', label: 'Cap' },
  { key: 'footwear', label: 'Footwear' },
];

type AdminTab = 'overview' | 'orders' | 'inventory' | 'rail' | 'brands' | 'coupons' | 'reviews';

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Refunded',
];

export const AdminView: React.FC = () => {
  const {
    user,
    dbHasCatalog,
    orders,
    products,
    brands,
    categories,
    reviews,
    coupons,
    movements,
    railProducts,
    railSettings,
    storeSettings,
    signInWithGoogle,
    signOut,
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
    deleteReview,
    updateStoreSettings,
    setActiveInvoiceOrder,
    resetDemoStore,
    navigate,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderStatus | 'all'>('all');
  const [courierDraft, setCourierDraft] = useState<Record<string, { courier: string; awb: string }>>({});
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('2990');
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState('4490');
  const [newProdColor, setNewProdColor] = useState('');
  const [newProdCat, setNewProdCat] = useState<CategorySlug>('shirts');
  const [newProdBrand, setNewProdBrand] = useState('b-ax');
  const [newProdOnRail, setNewProdOnRail] = useState(true);
  const [newProdRawPhoto, setNewProdRawPhoto] = useState<{
    dataUrl: string;
    mimeType: string;
    hasTransparency: boolean;
  } | null>(null);
  const [newProdImage, setNewProdImage] = useState<string>('');
  const [convertingPhoto, setConvertingPhoto] = useState(false);
  const [convertError, setConvertError] = useState('');
  const [photoStatusMsg, setPhotoStatusMsg] = useState('');
  const [bgTolerance, setBgTolerance] = useState(32);
  const [convertingProductId, setConvertingProductId] = useState<string | null>(null);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState<{ mainPrice: string; sellingPrice: string }>({
    mainPrice: '',
    sellingPrice: '',
  });
  const [whatsappDraft, setWhatsappDraft] = useState(storeSettings.whatsappNumber ?? '9353466425');
  const [instagramDraft, setInstagramDraft] = useState(storeSettings.instagramUrl ?? 'https://www.instagram.com/');

  useEffect(() => {
    setWhatsappDraft(storeSettings.whatsappNumber ?? '9353466425');
    setInstagramDraft(storeSettings.instagramUrl ?? 'https://www.instagram.com/');
  }, [storeSettings.whatsappNumber, storeSettings.instagramUrl]);

  // Category & Brand form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconKey>('shirts');
  const [newCatFilterDraft, setNewCatFilterDraft] = useState<Record<string, string>>({});
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandMonogram, setNewBrandMonogram] = useState('');
  const [newBrandOrigin, setNewBrandOrigin] = useState('Curated Authentic');
  const [newBrandDesc, setNewBrandDesc] = useState('');

  // New product extended state (fabric tag, collection badges, auto size stocks)
  const [newProdFabric, setNewProdFabric] = useState('');
  const [newProdNewArrival, setNewProdNewArrival] = useState(true);
  const [newProdBestSeller, setNewProdBestSeller] = useState(false);
  const [newProdSizeStocks, setNewProdSizeStocks] = useState<Partial<Record<SizeCode, number>>>({});

  // One-time coupon creator state
  const [couponCodeDraft, setCouponCodeDraft] = useState('');
  const [couponTypeDraft, setCouponTypeDraft] = useState<'percent' | 'flat'>('percent');
  const [couponValueDraft, setCouponValueDraft] = useState('10');
  const [couponMinOrderDraft, setCouponMinOrderDraft] = useState('0');
  const [couponFeedback, setCouponFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'Paid').reduce((s, o) => s + o.total, 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + p.variants.filter((v) => v.stock > 0 && v.stock <= 3).length,
        0
      ),
    [products]
  );

  const filteredOrders = useMemo(
    () =>
      orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter),
    [orders, orderFilter]
  );

  const brandSales = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) =>
      o.items.forEach((i) => {
        map.set(i.brandName, (map.get(i.brandName) || 0) + i.unitPrice * i.quantity);
      })
    );
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  const maxBrandSale = brandSales[0]?.[1] || 1;

  const exportOrdersCSV = () => {
    const header = 'OrderID,Invoice,Customer,Mobile,Status,PaymentStatus,Total,Date\n';
    const rows = orders
      .map((o) =>
        [
          csvSafeCell(o.id),
          csvSafeCell(o.invoiceNumber),
          csvSafeCell(o.customerName),
          csvSafeCell(o.customerMobile),
          csvSafeCell(o.status),
          csvSafeCell(o.paymentStatus),
          csvSafeCell(o.total),
          csvSafeCell(o.createdAt),
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selective-one-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isLightColorName = (colorName: string) => {
    const c = colorName.toLowerCase();
    return (
      c.includes('white') ||
      c.includes('ivory') ||
      c.includes('cream') ||
      c.includes('chalk') ||
      c.includes('bone') ||
      c.includes('light')
    );
  };

  const handleNewPhotoSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    forceRail = false
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setConvertError('');
    setPhotoStatusMsg('');
    setConvertingPhoto(true);
    try {
      const resized = await readAndResizeImageFile(file, 960);
      setNewProdRawPhoto(resized);
      if (forceRail) setNewProdOnRail(true);
      const isLight = isLightColorName(newProdColor);
      const prepared = await prepareHangerCutout(resized, isLight);
      if (!isSafeImageUrl(prepared.dataUrl)) {
        throw new Error('Image is too large to save. Try a smaller PNG, WebP, or JPG.');
      }
      setNewProdImage(prepared.dataUrl);
      if (prepared.mode === 'transparent') {
        setPhotoStatusMsg('Background-free cutout detected — added cleanly & aligned to the 3D rail hook.');
      } else if (prepared.mode === 'bg-removed') {
        setPhotoStatusMsg('Background removed automatically & aligned to the 3D rail hook. Adjust strength if needed.');
      } else {
        setPhotoStatusMsg('Photo loaded. For best 3D rail look, upload a background-free PNG/WebP or a hanger photo on a plain white background.');
      }
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Unable to read photo.');
    } finally {
      setConvertingPhoto(false);
    }
  };

  const handleRemoveWhiteBgNewPhoto = async (toleranceOverride?: number) => {
    if (!newProdRawPhoto) return;
    setConvertingPhoto(true);
    setConvertError('');
    setPhotoStatusMsg('');
    try {
      const tol = toleranceOverride ?? bgTolerance;
      const cutout = await knockoutWhiteToHangerPng(
        newProdRawPhoto.dataUrl,
        isLightColorName(newProdColor),
        tol
      );
      if (!isSafeImageUrl(cutout)) {
        throw new Error('Processed image exceeded safe storage limit. Try a smaller photo.');
      }
      setNewProdImage(cutout);
      setPhotoStatusMsg('Background removed & hanger hook aligned to the 3D rail.');
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Could not remove background.');
    } finally {
      setConvertingPhoto(false);
    }
  };

  const handleUpgradeExistingPhoto = async (prod: Product, file: File) => {
    setConvertingProductId(prod.id);
    setConvertError('');
    setPhotoStatusMsg('');
    try {
      const resized = await readAndResizeImageFile(file, 960);
      const isLight = isLightColorName(prod.colorName);
      const prepared = await prepareHangerCutout(resized, isLight);
      const nextImg = prepared.dataUrl;
      if (!isSafeImageUrl(nextImg)) {
        throw new Error('Image exceeded safe storage limit. Try a smaller PNG/WebP/JPG.');
      }
      const nextGallery = [
        nextImg,
        ...prod.gallery.filter((g) => g !== nextImg && isSafeImageUrl(g)),
      ].slice(0, 6);
      upsertProduct({ ...prod, image: nextImg, gallery: nextGallery });
      if (prepared.mode === 'transparent') {
        setPhotoStatusMsg(`Replaced ${prod.name} with your BG-free cutout (hook aligned to 3D rail).`);
      } else if (prepared.mode === 'bg-removed') {
        setPhotoStatusMsg(`Removed background from ${prod.name} & updated on 3D rail.`);
      } else {
        setPhotoStatusMsg(`Updated photo for ${prod.name}.`);
      }
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setConvertingProductId(null);
    }
  };

  const handleCreateProduct = (e: React.FormEvent, forceOnRail?: boolean) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const brand = brands.find((b) => b.id === newProdBrand) ?? brands[0];
    const id = `p-custom-${Date.now().toString(36)}`;
    const color = newProdColor.trim() || 'Classic';
    const primaryImg =
      newProdImage && isSafeImageUrl(newProdImage)
        ? newProdImage
        : '/assets/garments/rail-lacoste-white.png';
    const galleryImgs =
      newProdRawPhoto &&
      newProdRawPhoto.dataUrl !== primaryImg &&
      isSafeImageUrl(newProdRawPhoto.dataUrl)
        ? [primaryImg, newProdRawPhoto.dataUrl]
        : [primaryImg];
    const targetSizes = getSizesForCategory(newProdCat);
    const sizeRangeLabel = isBottomsCategory(newProdCat) ? '30–38' : 'S–XXL';
    const fabricLabel = newProdFabric.trim() || '100% Cotton';
    const skuStamp = Date.now().toString().slice(-4);
    const prod: Product = {
      id,
      name: newProdName.trim(),
      shortLabel: `${newProdName.trim()} – ${color}`.toUpperCase(),
      brandId: brand.id,
      brandName: brand.name,
      category: newProdCat,
      colorName: color,
      colorHex: '#DDD2C1',
      price: Math.max(1, Math.min(500000, Number(newProdPrice) || 2990)),
      ...(() => {
        const sellVal = Math.max(1, Math.min(500000, Number(newProdPrice) || 2990));
        const mainVal = Number(newProdOriginalPrice) || 0;
        return mainVal > sellVal ? { originalPrice: Math.min(500000, mainVal) } : {};
      })(),
      image: primaryImg,
      gallery: galleryImgs,
      description: 'Added via SELECTIVE ONE Admin Catalogue.',
      specLine: `${fabricLabel.toUpperCase()} · ${newProdCat.toUpperCase()} · ${sizeRangeLabel}`,
      fit: 'Regular Fit',
      fabric: fabricLabel,
      ...(newProdFabric.trim() ? { fabricTag: newProdFabric.trim() } : {}),
      care: 'Cold wash inside out.',
      sku: `SO-${skuStamp}`,
      featured: newProdBestSeller || true,
      newArrival: newProdNewArrival,
      bestSeller: newProdBestSeller,
      active: true,
      onRail: forceOnRail ?? newProdOnRail,
      railOrder: railProducts.length,
      variants: targetSizes.map((sz) => ({
        size: sz,
        color,
        stock:
          newProdSizeStocks[sz] !== undefined
            ? Math.max(0, Math.min(999, Number(newProdSizeStocks[sz]) || 0))
            : 5,
        sku: `SO-${skuStamp}-${sz}`,
      })),
    };
    upsertProduct(prod);
    setNewProdName('');
    setNewProdColor('');
    setNewProdFabric('');
    setNewProdNewArrival(true);
    setNewProdBestSeller(false);
    setNewProdSizeStocks({});
    setNewProdRawPhoto(null);
    setNewProdImage('');
    setConvertError('');
    setPhotoStatusMsg('');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await createCoupon({
        code: couponCodeDraft,
        type: couponTypeDraft,
        value: Number(couponValueDraft) || 0,
        minOrder: Number(couponMinOrderDraft) || 0,
      });
      if (!res.ok) {
        setCouponFeedback({ kind: 'err', text: res.error || 'Could not create coupon.' });
        return;
      }
      setCouponFeedback({
        kind: 'ok',
        text: `One-time coupon ${couponCodeDraft.trim().toUpperCase()} created and live!`,
      });
      setCouponCodeDraft('');
      setCouponValueDraft(couponTypeDraft === 'percent' ? '10' : '500');
      setCouponMinOrderDraft('0');
    } finally {
      setCreatingCoupon(false);
    }
  };

  const handleAddCategoryFilter = (cat: Category) => {
    const raw = (newCatFilterDraft[cat.id] || '').trim();
    if (!raw) return;
    const current = cat.filters ?? [];
    if (current.some((f) => f.toLowerCase() === raw.toLowerCase())) {
      setNewCatFilterDraft((prev) => ({ ...prev, [cat.id]: '' }));
      return;
    }
    if (current.length >= 20) return;
    upsertCategory({ ...cat, filters: [...current, raw] });
    setNewCatFilterDraft((prev) => ({ ...prev, [cat.id]: '' }));
  };

  const handleRemoveCategoryFilter = (cat: Category, filterLabel: string) => {
    const next = (cat.filters ?? []).filter((f) => f !== filterLabel);
    upsertCategory({ ...cat, filters: next });
  };

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCatName.trim();
    if (!clean) return;
    const slug = slugify(clean) || `cat-${Date.now().toString(36)}`;
    const cat: Category = {
      id: `cat-${slug}-${Date.now().toString(36).slice(-3)}`,
      name: clean.toUpperCase(),
      slug,
      iconKey: newCatIcon,
      active: true,
      order: categories.length,
    };
    upsertCategory(cat);
    setNewCatName('');
  };

  const handleCreateBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newBrandName.trim();
    if (!clean) return;
    const slug = slugify(clean) || `brand-${Date.now().toString(36)}`;
    const monogram =
      newBrandMonogram.trim().toUpperCase().slice(0, 6) ||
      clean
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 4);
    const brand: Brand = {
      id: `b-${slug}-${Date.now().toString(36).slice(-3)}`,
      name: clean,
      slug,
      monogram: monogram || 'BR',
      origin: newBrandOrigin.trim() || 'Curated Authentic',
      description: newBrandDesc.trim() || 'Curated label added via Studio Dashboard.',
      active: true,
    };
    upsertBrand(brand);
    setNewBrandName('');
    setNewBrandMonogram('');
    setNewBrandOrigin('Curated Authentic');
    setNewBrandDesc('');
  };

  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);
  const selectedNewCategoryObj = sortedCategories.find((c) => c.slug === newProdCat);
  const selectedNewCatFilters = selectedNewCategoryObj?.filters ?? [];
  const activeNewProdSizes = getSizesForCategory(newProdCat);
  const isNewProdBottoms = isBottomsCategory(newProdCat);

  // Strict admin-only gate — never expose dashboard data or controls to guests or regular customers
  if (!user.isSignedIn || !user.isAdmin) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-20 sm:py-28">
        <div className="bg-ivory border border-border-warm rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-beige border border-border-warm mx-auto flex items-center justify-center text-ink">
            <Lock className="w-6 h-6" strokeWidth={1.4} />
          </div>
          <div className="space-y-2">
            <p className="text-[10.5px] font-semibold tracking-[0.22em] uppercase text-taupe">
              Restricted Area
            </p>
            <h1 className="font-serif text-[32px] leading-tight text-ink">
              {!user.isSignedIn ? 'Administrator Sign-In' : 'Access Restricted'}
            </h1>
            <p className="text-[13.5px] text-taupe leading-relaxed">
              {!user.isSignedIn
                ? 'This console is reserved for the authorized store administrator. Sign in with Google to continue.'
                : 'Access restricted to authorized store administrator.'}
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-3">
            {!user.isSignedIn ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.16em] uppercase hover:bg-navy transition-colors"
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full h-12 rounded-full border border-ink text-ink text-[12px] font-semibold tracking-[0.16em] uppercase hover:bg-ink hover:text-ivory transition-colors inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full h-10 text-[11px] font-semibold uppercase tracking-[0.16em] text-taupe hover:text-ink"
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border-warm">
        <div>
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-bronze">
            ADMINISTRATION · ORDER CONTROL
          </p>
          <h1 className="mt-1 font-serif text-[34px] sm:text-[42px] leading-none text-ink">
            Studio Dashboard
          </h1>
          <p className="text-[12.5px] text-taupe mt-2">
            {user.isAdmin
              ? `Cloud Firestore connected · Signed in as ${user.email}`
              : 'Sign in with your verified Google admin account to manage live orders & inventory.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!user.isAdmin ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-10 px-5 rounded-full bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em]"
            >
              Sign in as Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void syncSeedCatalogToCloud()}
              className="h-10 px-4 rounded-full bg-navy text-ivory text-[11px] font-semibold uppercase tracking-[0.14em]"
            >
              {dbHasCatalog ? 'Sync Catalogue to DB' : 'Publish Catalogue to DB'}
            </button>
          )}
          <button
            type="button"
            onClick={exportOrdersCSV}
            className="h-10 px-4 rounded-full border border-ink/40 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink inline-flex items-center gap-1.5 hover:border-ink"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={resetDemoStore}
            className="h-10 px-4 rounded-full border border-border-warm text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe inline-flex items-center gap-1.5 hover:text-ink"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Cache
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="h-10 px-5 rounded-full bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em]"
          >
            View Storefront
          </button>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview' as AdminTab, label: 'Overview', icon: LayoutDashboard },
          { id: 'orders' as AdminTab, label: `Order Control (${orders.length})`, icon: PackageCheck },
          { id: 'inventory' as AdminTab, label: 'Inventory & Products', icon: Layers },
          { id: 'rail' as AdminTab, label: '3D Rail Showcase', icon: SlidersHorizontal },
          { id: 'brands' as AdminTab, label: 'Categories & Brands', icon: Tag },
          { id: 'coupons' as AdminTab, label: `Coupons (${coupons.length})`, icon: Ticket },
          { id: 'reviews' as AdminTab, label: `Reviews (${reviews.length})`, icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-10 px-4 rounded-full text-[11.5px] font-semibold uppercase tracking-[0.1em] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id ? 'bg-cta text-ivory' : 'bg-tile/80 text-ink hover:bg-ivory'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Paid Revenue', value: formatINR(totalRevenue), sub: `${orders.filter((o) => o.paymentStatus === 'Paid').length} paid orders` },
              { label: 'Orders Pending Pack', value: String(orders.filter((o) => o.status === 'Confirmed' || o.status === 'Processing').length), sub: 'Ready for dispatch' },
              { label: 'Active Products', value: String(products.filter((p) => p.active).length), sub: `${railProducts.length} featured on rail` },
              { label: 'Low-Stock Variants', value: String(lowStockCount), sub: '≤ 3 units remaining' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-ivory border border-border-warm rounded-2xl p-5"
              >
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-taupe">
                  {kpi.label}
                </p>
                <p className="mt-2 font-serif text-[32px] leading-none text-ink tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-2 text-[12px] text-taupe">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-ivory border border-border-warm rounded-2xl p-6">
              <h2 className="font-serif text-[24px] text-ink mb-5">
                Revenue by Label
              </h2>
              <div className="space-y-4">
                {brandSales.map(([brandName, amt]) => (
                  <div key={brandName} className="space-y-1.5">
                    <div className="flex justify-between text-[13px] tabular-nums">
                      <span className="font-medium text-ink">{brandName}</span>
                      <span className="font-semibold text-ink">{formatINR(amt)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-tile overflow-hidden">
                      <div
                        className="h-full bg-cta rounded-full"
                        style={{ width: `${Math.max(8, (amt / maxBrandSale) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-ivory border border-border-warm rounded-2xl p-6">
              <h2 className="font-serif text-[24px] text-ink mb-4">
                Recent Stock Audit Log
              </h2>
              <div className="divide-y divide-border-warm/60 text-[12.5px]">
                {movements.slice(0, 6).map((mv) => (
                  <div key={mv.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">
                        {mv.productName} · Size {mv.size}
                      </p>
                      <p className="text-[11px] text-taupe">{mv.reason}</p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className={`font-bold ${mv.delta < 0 ? 'text-[#9A3412]' : 'text-navy'}`}>
                        {mv.delta > 0 ? `+${mv.delta}` : mv.delta}
                      </span>
                      <p className="text-[10.5px] text-taupe">Bal {mv.newStock}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDER CONTROL */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['all', ...ORDER_STATUSES] as (OrderStatus | 'all')[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderFilter(st)}
                className={`h-8 px-3.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 ${
                  orderFilter === st ? 'bg-navy text-ivory' : 'bg-ivory border border-border-warm text-ink'
                }`}
              >
                {st === 'all' ? 'All Orders' : st}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const draft = courierDraft[order.id] ?? {
                courier: order.courierName || '',
                awb: order.trackingNumber || '',
              };
              return (
                <div
                  key={order.id}
                  className="bg-ivory border border-border-warm rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe tabular-nums">
                        {order.id} · {order.invoiceNumber}
                      </p>
                      <p className="font-serif text-[22px] text-ink mt-0.5">
                        {order.customerName} — {formatINR(order.total)}
                      </p>
                      <p className="text-[12px] text-taupe">
                        {order.address.city}, {order.address.state} · {order.customerMobile}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(
                            order.id,
                            e.target.value as OrderStatus,
                            undefined,
                            draft.courier || undefined,
                            draft.awb || undefined
                          )
                        }
                        className="h-9 px-3 rounded-lg bg-white border border-border-warm text-[12px] font-semibold text-ink"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setActiveInvoiceOrder(order)}
                        className="h-9 px-3.5 rounded-lg border border-ink text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 text-ink hover:bg-ink hover:text-ivory"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 pt-3 border-t border-border-warm/60">
                    <input
                      placeholder="Courier name (e.g. Blue Dart)"
                      value={draft.courier}
                      onChange={(e) =>
                        setCourierDraft({
                          ...courierDraft,
                          [order.id]: { ...draft, courier: e.target.value },
                        })
                      }
                      className="h-9 px-3 rounded-lg bg-white/80 border border-border-warm text-[12.5px]"
                    />
                    <input
                      placeholder="Tracking AWB number"
                      value={draft.awb}
                      onChange={(e) =>
                        setCourierDraft({
                          ...courierDraft,
                          [order.id]: { ...draft, awb: e.target.value },
                        })
                      }
                      className="h-9 px-3 rounded-lg bg-white/80 border border-border-warm text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateOrderStatus(order.id, 'Shipped', undefined, draft.courier, draft.awb)
                      }
                      className="h-9 px-4 rounded-lg bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.12em]"
                    >
                      Mark Shipped &amp; Save AWB
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INVENTORY & PRODUCTS */}
      {tab === 'inventory' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateProduct}
            className="bg-ivory border border-border-warm rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-[22px] text-ink leading-tight">
                  Add Product &amp; Upload 3D Rail Cutout
                </h2>
                <p className="text-[12px] text-taupe">
                  Upload any ready-made transparent PNG/WebP hanger cutout — it automatically aligns to the 3D rail hook for free. Plain white backgrounds can also be removed right here.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-[11.5px] font-medium text-ink cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={newProdOnRail}
                  onChange={(e) => setNewProdOnRail(e.target.checked)}
                  className="accent-ink w-4 h-4"
                />
                Place on 3D Rail
              </label>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 items-end">
              <label className="sm:col-span-3 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Product Name
                </span>
                <input
                  required
                  maxLength={120}
                  placeholder="e.g. Oxford Button-Down Shirt"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px]"
                />
              </label>
              <label className="sm:col-span-2 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Colour
                </span>
                <input
                  maxLength={40}
                  placeholder="e.g. Navy"
                  value={newProdColor}
                  onChange={(e) => setNewProdColor(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px]"
                />
              </label>
              <label className="sm:col-span-2 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Main Price / MRP (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  placeholder="Optional"
                  value={newProdOriginalPrice}
                  onChange={(e) => setNewProdOriginalPrice(e.target.value)}
                  className="mt-1 w-full h-10 px-2.5 rounded-xl bg-white border border-border-warm text-[13px] tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Selling Price (₹)
                </span>
                <input
                  type="number"
                  min={1}
                  max={500000}
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  className="mt-1 w-full h-10 px-2.5 rounded-xl bg-white border border-border-warm text-[13px] tabular-nums"
                />
              </label>
              <label className="sm:col-span-3 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Label &amp; Category
                </span>
                <div className="mt-1 flex gap-2">
                  <select
                    value={newProdBrand}
                    onChange={(e) => setNewProdBrand(e.target.value)}
                    className="flex-1 min-w-0 h-10 px-2 rounded-xl bg-white border border-border-warm text-[12px]"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                  <select
                    value={newProdCat}
                    onChange={(e) => setNewProdCat(e.target.value as CategorySlug)}
                    className="flex-1 min-w-0 h-10 px-2 rounded-xl bg-white border border-border-warm text-[12px]"
                  >
                    {sortedCategories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name.charAt(0) + c.name.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            </div>

            {/* Fabric Tag, Collection Flags & Auto Size Stock (30–38 for Bottoms, S–XXL otherwise) */}
            <div className="pt-3 border-t border-border-warm/60 grid md:grid-cols-12 gap-3.5 items-end">
              <label className="md:col-span-3 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Fabric / Style Filter
                </span>
                <input
                  list="new-prod-fabric-options"
                  placeholder={selectedNewCatFilters[0] ? `e.g. ${selectedNewCatFilters[0]}` : 'e.g. Cotton, Silk, Lycra'}
                  value={newProdFabric}
                  onChange={(e) => setNewProdFabric(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px]"
                />
                <datalist id="new-prod-fabric-options">
                  {selectedNewCatFilters.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
              </label>

              <div className="md:col-span-4 flex flex-wrap items-center gap-3 h-10">
                <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProdNewArrival}
                    onChange={(e) => setNewProdNewArrival(e.target.checked)}
                    className="w-4 h-4 accent-ink"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProdBestSeller}
                    onChange={(e) => setNewProdBestSeller(e.target.checked)}
                    className="w-4 h-4 accent-bronze"
                  />
                  Best Seller
                </label>
              </div>

              <div className="md:col-span-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                  {isNewProdBottoms
                    ? 'Waist Sizes Auto-Set (30–38) · Initial Stock'
                    : 'Sizes (S–XXL) · Initial Stock'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeNewProdSizes.map((sz) => (
                    <label
                      key={sz}
                      className="inline-flex items-center gap-1 px-2 h-9 rounded-lg bg-white border border-border-warm text-[11px] font-bold text-ink"
                    >
                      <span>{sz}</span>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={newProdSizeStocks[sz] ?? 5}
                        onChange={(e) =>
                          setNewProdSizeStocks((prev) => ({
                            ...prev,
                            [sz]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-10 text-center text-[11.5px] font-semibold tabular-nums focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-border-warm/60">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-16 h-20 rounded-xl showroom-wall border border-border-warm/70 flex items-start justify-center overflow-hidden shrink-0">
                  <div className="absolute inset-x-0 top-[7px] h-[2px] metallic-rail" aria-hidden="true" />
                  {newProdImage ? (
                    <img
                      src={newProdImage}
                      alt="Upload preview"
                      className={`relative z-10 w-full h-full mt-[5px] ${
                        newProdImage.endsWith('.png') || newProdImage.startsWith('data:image/png') || newProdImage.startsWith('data:image/webp')
                          ? 'object-contain'
                          : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <Upload className="w-4 h-4 text-taupe/70 mt-7" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="h-9 px-3.5 rounded-xl bg-white border border-border-warm text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:border-ink cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    {newProdRawPhoto ? 'Change Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleNewPhotoSelect}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!newProdRawPhoto || newProdRawPhoto.hasTransparency || convertingPhoto}
                    onClick={() => void handleRemoveWhiteBgNewPhoto()}
                    className="h-9 px-3.5 rounded-xl bg-navy text-ivory text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-ink disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {convertingPhoto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5" />
                        Remove White BG (Free)
                      </>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="h-10 px-6 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em] hover:bg-navy whitespace-nowrap shrink-0"
              >
                Add to Inventory
              </button>
            </div>

            {photoStatusMsg && (
              <p className="text-[12px] text-navy bg-[#ECFDF5]/80 border border-navy/15 rounded-xl px-3.5 py-2.5 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{photoStatusMsg}</span>
              </p>
            )}
            {convertError && (
              <p className="text-[12px] text-[#991B1B] bg-[#FEE2E2]/60 border border-[#DC2626]/25 rounded-xl px-3.5 py-2.5">
                {convertError}
              </p>
            )}
          </form>

          <div className="space-y-3">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="bg-ivory border border-border-warm rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-14 rounded-lg bg-tile overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${
                        prod.image.endsWith('.png') ||
                        prod.image.startsWith('data:image/png') ||
                        prod.image.startsWith('data:image/webp')
                          ? 'object-contain p-1'
                          : 'object-cover object-top'
                      }`}
                    />
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      {prod.brandName} · {prod.sku}
                    </p>
                    <p className="font-serif text-[20px] text-ink leading-tight">
                      {prod.name} — {prod.colorName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <label className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-bronze hover:text-ink cursor-pointer">
                        {convertingProductId === prod.id ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Updating photo…
                          </>
                        ) : (
                          <>
                            <Upload className="w-3 h-3" />
                            Upload New Cutout / Photo
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={convertingProductId !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) void handleUpgradeExistingPhoto(prod, file);
                          }}
                          className="hidden"
                        />
                      </label>
                      {confirmDeleteProdId === prod.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              deleteProduct(prod.id);
                              setConfirmDeleteProdId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#991B1B] text-white text-[10px] font-semibold uppercase tracking-[0.08em] hover:bg-[#7F1D1D]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProdId(null)}
                            className="text-[10px] font-semibold uppercase tracking-[0.08em] text-taupe hover:text-ink"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProdId(prod.id)}
                          aria-label={`Delete ${prod.name}`}
                          className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#991B1B] hover:text-[#7F1D1D]"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="text-[13.5px] font-bold text-ink">
                        {formatINR(prod.price)}
                      </span>
                      {prod.originalPrice && prod.originalPrice > prod.price && (
                        <>
                          <span className="price-strike text-[11.5px] text-taupe">
                            {formatINR(prod.originalPrice)}
                          </span>
                          <span className="discount-sticker inline-flex items-center px-1.5 py-0.5 rounded bg-[#991B1B] text-ivory text-[9px] font-extrabold uppercase tracking-[0.08em]">
                            {Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)}% OFF
                          </span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (editingPriceId === prod.id) {
                            setEditingPriceId(null);
                          } else {
                            setEditingPriceId(prod.id);
                            setPriceDraft({
                              mainPrice: String(prod.originalPrice ?? ''),
                              sellingPrice: String(prod.price),
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-border-warm text-[10px] font-semibold uppercase tracking-[0.08em] text-navy hover:border-ink"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {editingPriceId === prod.id ? 'Close' : 'Edit Price'}
                      </button>
                      <button
                        type="button"
                        onClick={() => upsertProduct({ ...prod, newArrival: !prod.newArrival })}
                        className={`px-2 py-0.5 rounded-full border text-[9.5px] font-bold uppercase tracking-[0.08em] transition-colors ${
                          prod.newArrival
                            ? 'bg-navy border-navy text-ivory'
                            : 'bg-transparent border-border-warm text-taupe hover:border-ink'
                        }`}
                      >
                        {prod.newArrival ? '✓ New Arrival' : '+ New Arrival'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          upsertProduct({
                            ...prod,
                            bestSeller: !(prod.bestSeller ?? prod.featured),
                          })
                        }
                        className={`px-2 py-0.5 rounded-full border text-[9.5px] font-bold uppercase tracking-[0.08em] transition-colors ${
                          prod.bestSeller ?? prod.featured
                            ? 'bg-bronze border-bronze text-ivory'
                            : 'bg-transparent border-border-warm text-taupe hover:border-ink'
                        }`}
                      >
                        {prod.bestSeller ?? prod.featured ? '✓ Best Seller' : '+ Best Seller'}
                      </button>
                      <select
                        aria-label={`Fabric tag for ${prod.name}`}
                        value={prod.fabricTag || ''}
                        onChange={(e) =>
                          upsertProduct({ ...prod, fabricTag: e.target.value || undefined })
                        }
                        className="h-6 px-1.5 rounded-full bg-white border border-border-warm text-[10px] font-semibold text-ink"
                      >
                        <option value="">Fabric: Auto</option>
                        {(
                          sortedCategories.find((c) => c.slug === prod.category)?.filters ?? [
                            'Cotton',
                            'Oxford',
                            'Linen',
                            'Silk',
                            'Lycra',
                          ]
                        ).map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                    {editingPriceId === prod.id && (
                      <div className="mt-2.5 p-3 rounded-xl bg-beige/75 border border-border-warm flex flex-wrap items-end gap-2.5">
                        <label className="block">
                          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-taupe">
                            Main Price / MRP (₹)
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={500000}
                            value={priceDraft.mainPrice}
                            placeholder="Optional"
                            onChange={(e) => setPriceDraft((d) => ({ ...d, mainPrice: e.target.value }))}
                            className="mt-0.5 w-28 h-8 px-2 rounded-lg bg-white border border-border-warm text-[12px] tabular-nums"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-taupe">
                            Selling Price (₹)
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={500000}
                            value={priceDraft.sellingPrice}
                            onChange={(e) => setPriceDraft((d) => ({ ...d, sellingPrice: e.target.value }))}
                            className="mt-0.5 w-28 h-8 px-2 rounded-lg bg-white border border-border-warm text-[12px] tabular-nums"
                          />
                        </label>
                        {Number(priceDraft.mainPrice) > Number(priceDraft.sellingPrice) && Number(priceDraft.sellingPrice) > 0 && (
                          <div className="flex items-center gap-1.5 h-8 tabular-nums">
                            <span className="price-strike text-[11px] text-taupe">
                              {formatINR(Number(priceDraft.mainPrice))}
                            </span>
                            <span className="discount-sticker px-1.5 py-0.5 rounded bg-[#991B1B] text-ivory text-[9px] font-extrabold uppercase">
                              {Math.round(((Number(priceDraft.mainPrice) - Number(priceDraft.sellingPrice)) / Number(priceDraft.mainPrice)) * 100)}% OFF
                            </span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const sell = Math.max(1, Math.min(500000, Number(priceDraft.sellingPrice) || prod.price));
                            const main = Number(priceDraft.mainPrice) || 0;
                            const nextProd: Product = { ...prod, price: sell };
                            if (main > sell) {
                              nextProd.originalPrice = Math.min(500000, main);
                            } else {
                              delete nextProd.originalPrice;
                            }
                            upsertProduct(nextProd);
                            setEditingPriceId(null);
                          }}
                          className="h-8 px-3.5 rounded-lg bg-cta text-ivory text-[10.5px] font-semibold uppercase tracking-[0.1em] hover:bg-navy"
                        >
                          Save Price
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {prod.variants.map((v) => (
                    <div
                      key={v.size}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11.5px] tabular-nums ${
                        v.stock === 0
                          ? 'bg-[#FEE2E2]/60 border-[#DC2626]/30 text-[#991B1B]'
                          : v.stock <= 3
                          ? 'bg-[#FEF3C7]/70 border-bronze/40 text-ink'
                          : 'bg-white border-border-warm text-ink'
                      }`}
                    >
                      <span className="font-bold mr-0.5">{v.size}:</span>
                      <button
                        type="button"
                        aria-label={`Decrease ${v.size} stock`}
                        onClick={() => adjustStock(prod.id, v.size, -1, 'Admin manual adjustment')}
                        className="w-5 h-5 flex items-center justify-center hover:text-bronze"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-semibold">{v.stock}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${v.size} stock`}
                        onClick={() => adjustStock(prod.id, v.size, 1, 'Admin restock')}
                        className="w-5 h-5 flex items-center justify-center hover:text-bronze"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3D RAIL SHOWCASE */}
      {tab === 'rail' && (
        <div className="space-y-6">
          <div className="bg-ivory border border-border-warm rounded-2xl p-5 sm:p-6 grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                Rail Collection Kicker
              </span>
              <input
                value={railSettings.kicker}
                onChange={(e) => updateRailSettings({ kicker: e.target.value })}
                className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white border border-border-warm text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                Hero Heading
              </span>
              <input
                value={railSettings.heading}
                onChange={(e) => updateRailSettings({ heading: e.target.value })}
                className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white border border-border-warm text-[13px]"
              />
            </label>
          </div>

          {/* Direct Upload Card inside 3D Rail Showcase */}
          <form
            onSubmit={(e) => handleCreateProduct(e, true)}
            className="bg-ivory border border-border-warm rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-bronze">
                Direct 3D Rail Upload · Free
              </p>
              <h2 className="mt-0.5 font-serif text-[24px] text-ink leading-tight">
                Add Shirt Image to 3D Slideshow
              </h2>
              <p className="text-[12.5px] text-taupe mt-1">
                Upload a background-free shirt-on-hanger PNG/WebP and it mounts directly onto the rail with no background. White or light studio backgrounds are stripped automatically.
              </p>
            </div>

            <div className="grid md:grid-cols-12 gap-5 items-start">
              {/* Live Showroom Rail Preview */}
              <div className="md:col-span-4 flex flex-col items-center gap-3">
                <div className="relative w-full max-w-[210px] aspect-[580/760] rounded-2xl showroom-wall border border-border-warm/80 overflow-hidden flex items-start justify-center shadow-inner">
                  <div className="absolute inset-x-0 top-[22px] h-[5px] metallic-rail z-10" aria-hidden="true" />
                  {newProdImage ? (
                    <img
                      src={newProdImage}
                      alt="3D rail hanger preview"
                      className="relative z-10 w-[86%] h-[88%] mt-[16px] object-contain drop-shadow-[0_18px_22px_rgba(32,26,20,0.22)]"
                    />
                  ) : (
                    <div className="mt-24 px-4 text-center space-y-2">
                      <Upload className="w-7 h-7 text-taupe/70 mx-auto" />
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                        Hanger Preview
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  <label className="h-9 px-4 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-navy cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    {newProdRawPhoto ? 'Change Image' : 'Upload BG-Free Image'}
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      onChange={(e) => void handleNewPhotoSelect(e, true)}
                      className="hidden"
                    />
                  </label>
                  {newProdRawPhoto && !newProdRawPhoto.hasTransparency && (
                    <button
                      type="button"
                      disabled={convertingPhoto}
                      onClick={() => void handleRemoveWhiteBgNewPhoto()}
                      className="h-9 px-3.5 rounded-xl bg-white border border-border-warm text-[11px] font-semibold uppercase tracking-[0.1em] text-ink hover:border-ink inline-flex items-center gap-1.5 disabled:opacity-45"
                    >
                      {convertingPhoto ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" />
                      )}
                      Remove BG
                    </button>
                  )}
                </div>

                {newProdRawPhoto && !newProdRawPhoto.hasTransparency && (
                  <div className="w-full max-w-[210px] space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.1em] text-taupe">
                      <span>BG Removal</span>
                      <span className="tabular-nums">{bgTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={75}
                      value={bgTolerance}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setBgTolerance(val);
                      }}
                      onMouseUp={() => void handleRemoveWhiteBgNewPhoto(bgTolerance)}
                      onTouchEnd={() => void handleRemoveWhiteBgNewPhoto(bgTolerance)}
                      className="w-full accent-navy cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setNewProdImage(newProdRawPhoto.dataUrl)}
                      className="text-[10.5px] text-taupe hover:text-ink underline underline-offset-2"
                    >
                      Use original image instead
                    </button>
                  </div>
                )}
              </div>

              {/* Fields */}
              <div className="md:col-span-8 space-y-3.5">
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Shirt / Polo Name
                    </span>
                    <input
                      required
                      maxLength={120}
                      placeholder="e.g. Oxford Button-Down Shirt"
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Colour
                    </span>
                    <input
                      maxLength={40}
                      placeholder="e.g. Navy / Ivory Stripe"
                      value={newProdColor}
                      onChange={(e) => setNewProdColor(e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px]"
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Main Price / MRP (₹)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={500000}
                      placeholder="e.g. 4990"
                      value={newProdOriginalPrice}
                      onChange={(e) => setNewProdOriginalPrice(e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Selling Price (₹)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={500000}
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Brand Label
                    </span>
                    <select
                      value={newProdBrand}
                      onChange={(e) => setNewProdBrand(e.target.value)}
                      className="mt-1 w-full h-10 px-2.5 rounded-xl bg-white border border-border-warm text-[13px]"
                    >
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Category
                    </span>
                    <select
                      value={newProdCat}
                      onChange={(e) => setNewProdCat(e.target.value as CategorySlug)}
                      className="mt-1 w-full h-10 px-2.5 rounded-xl bg-white border border-border-warm text-[13px]"
                    >
                      {sortedCategories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name.charAt(0) + c.name.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {Number(newProdOriginalPrice) > Number(newProdPrice) && Number(newProdPrice) > 0 && (
                  <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-xl bg-beige/70 border border-border-warm/80 tabular-nums">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Live Price Preview:
                    </span>
                    <span className="text-[14px] font-extrabold text-ink">
                      {formatINR(Number(newProdPrice))}
                    </span>
                    <span className="price-strike text-[12px] text-taupe">
                      {formatINR(Number(newProdOriginalPrice))}
                    </span>
                    <span className="discount-sticker px-2 py-0.5 rounded bg-[#991B1B] text-ivory text-[9.5px] font-extrabold uppercase tracking-[0.1em]">
                      {Math.round(((Number(newProdOriginalPrice) - Number(newProdPrice)) / Number(newProdOriginalPrice)) * 100)}% OFF
                    </span>
                  </div>
                )}

                {photoStatusMsg && (
                  <p className="text-[12px] text-navy bg-[#ECFDF5]/80 border border-navy/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{photoStatusMsg}</span>
                  </p>
                )}
                {convertError && (
                  <p className="text-[12px] text-[#991B1B] bg-[#FEE2E2]/60 border border-[#DC2626]/25 rounded-xl px-3.5 py-2.5">
                    {convertError}
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={!newProdImage || convertingPhoto}
                    className="h-11 px-7 rounded-xl bg-cta text-ivory text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-navy disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Add Shirt to 3D Rail
                  </button>
                  <span className="text-[11.5px] text-taupe">
                    {newProdImage
                      ? 'Ready to mount straight onto the 3D slideshow.'
                      : 'Upload your BG-free shirt-on-hanger image first.'}
                  </span>
                </div>
              </div>
            </div>
          </form>

          <div className="bg-ivory border border-border-warm rounded-2xl p-5 space-y-3">
            <h2 className="font-serif text-[24px] text-ink">
              Active Garments On The Rail ({railProducts.length})
            </h2>
            {railProducts.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 py-2.5 border-b border-border-warm/60 last:border-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[12px] font-bold text-taupe w-6 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-10 h-12 object-contain bg-tile rounded p-0.5 shrink-0"
                  />
                  <span className="text-[13.5px] font-medium text-ink truncate">
                    {p.shortLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="h-8 px-2.5 rounded-lg border border-border-warm text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink hover:border-ink cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                    {convertingProductId === p.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span className="hidden sm:inline">Replace Image</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      disabled={convertingProductId !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void handleUpgradeExistingPhoto(p, file);
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderRailProduct(p.id, 'up')}
                    aria-label="Move earlier"
                    className="w-8 h-8 rounded-lg border border-border-warm flex items-center justify-center disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === railProducts.length - 1}
                    onClick={() => reorderRailProduct(p.id, 'down')}
                    aria-label="Move later"
                    className="w-8 h-8 rounded-lg border border-border-warm flex items-center justify-center disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleProductOnRail(p.id)}
                    className="h-8 px-3 rounded-lg border border-border-warm text-[11px] font-semibold uppercase text-taupe hover:text-ink"
                  >
                    Remove
                  </button>
                  {confirmDeleteProdId === p.id ? (
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteProduct(p.id);
                          setConfirmDeleteProdId(null);
                        }}
                        className="h-8 px-2.5 rounded-lg bg-[#991B1B] text-white text-[10.5px] font-semibold uppercase tracking-[0.06em] hover:bg-[#7F1D1D]"
                      >
                        Delete?
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProdId(null)}
                        className="h-8 px-2 rounded-lg border border-border-warm text-[10.5px] font-semibold uppercase text-taupe hover:text-ink"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProdId(p.id)}
                      title="Delete product permanently"
                      aria-label={`Delete ${p.name} permanently`}
                      className="w-8 h-8 rounded-lg border border-[#DC2626]/30 text-[#991B1B] hover:bg-[#FEE2E2]/60 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {products.some((p) => !p.onRail) && (
            <div className="bg-ivory border border-border-warm rounded-2xl p-5 space-y-3">
              <div>
                <h3 className="font-serif text-[20px] text-ink">
                  Add Other Inventory Items to 3D Rail
                </h3>
                <p className="text-[12px] text-taupe">
                  Upload a BG-free cutout right on any item below, then click Add to Rail.
                </p>
              </div>
              <div className="divide-y divide-border-warm/60">
                {products
                  .filter((p) => !p.onRail)
                  .map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-12 object-contain bg-tile rounded p-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-ink truncate">
                            {p.name} — {p.colorName}
                          </p>
                          <p className="text-[11px] text-taupe">{p.brandName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="h-8 px-2.5 rounded-lg border border-border-warm text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink hover:border-ink cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                          {convertingProductId === p.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          <span className="hidden sm:inline">BG-Free Photo</span>
                          <input
                            type="file"
                            accept="image/png,image/webp,image/jpeg"
                            disabled={convertingProductId !== null}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (file) void handleUpgradeExistingPhoto(p, file);
                            }}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => toggleProductOnRail(p.id)}
                          className="h-8 px-3.5 rounded-lg bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.1em] hover:bg-navy shrink-0"
                        >
                          Add to Rail
                        </button>
                        {confirmDeleteProdId === p.id ? (
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                deleteProduct(p.id);
                                setConfirmDeleteProdId(null);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#991B1B] text-white text-[10.5px] font-semibold uppercase tracking-[0.06em] hover:bg-[#7F1D1D]"
                            >
                              Delete?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProdId(null)}
                              className="h-8 px-2 rounded-lg border border-border-warm text-[10.5px] font-semibold uppercase text-taupe hover:text-ink"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProdId(p.id)}
                            title="Delete product permanently"
                            aria-label={`Delete ${p.name} permanently`}
                            className="w-8 h-8 rounded-lg border border-[#DC2626]/30 text-[#991B1B] hover:bg-[#FEE2E2]/60 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES, BRANDS & SETTINGS */}
      {tab === 'brands' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* CATEGORIES MANAGER */}
            <div className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-serif text-[24px] text-ink">Storefront Categories</h2>
                <p className="text-[12px] text-taupe mt-0.5">
                  Updates homepage tiles, menu drawer, shop filters, and footer live.
                </p>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-3 p-4 rounded-xl bg-beige/70 border border-border-warm/70">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Add New Category
                </p>
                <div className="flex gap-2">
                  <input
                    required
                    placeholder="e.g. Footwear, Polos, Outerwear"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.12em] shrink-0"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ICON_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setNewCatIcon(preset.key)}
                      className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                        newCatIcon === preset.key
                          ? 'bg-cta text-ivory border-cta'
                          : 'bg-white border-border-warm text-ink hover:border-ink/40'
                      }`}
                    >
                      <CategoryGarmentIcon slug={preset.key} className="w-4 h-4" />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </form>

              <div className="divide-y divide-border-warm/60">
                {sortedCategories.map((c, idx) => (
                  <div key={c.id} className="py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-tile flex items-center justify-center shrink-0">
                          <CategoryGarmentIcon slug={c.iconKey} className="w-5 h-5 text-ink" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-ink truncate">
                            {c.name}
                            {isBottomsCategory(c.slug) && (
                              <span className="ml-2 text-[9.5px] font-bold uppercase tracking-[0.08em] text-bronze">
                                Waist 30–38
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-taupe truncate">/{c.slug}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderCategory(c.id, 'up')}
                          aria-label={`Move ${c.name} up`}
                          className="w-7 h-7 rounded-lg border border-border-warm flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedCategories.length - 1}
                          onClick={() => reorderCategory(c.id, 'down')}
                          aria-label={`Move ${c.name} down`}
                          className="w-7 h-7 rounded-lg border border-border-warm flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCategoryActive(c.id)}
                          className={`h-7 px-2.5 rounded-full text-[10.5px] font-semibold uppercase ${
                            c.active ? 'bg-cta text-ivory' : 'bg-tile text-taupe'
                          }`}
                        >
                          {c.active ? 'Visible' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCategory(c.id)}
                          aria-label={`Delete ${c.name}`}
                          className="w-7 h-7 rounded-lg border border-border-warm flex items-center justify-center text-taupe hover:text-[#991B1B] hover:border-[#DC2626]/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Per-Category Fabric / Style Filters Manager */}
                    <div className="pl-12 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-taupe mr-0.5">
                          Filters:
                        </span>
                        {(c.filters ?? []).map((f) => (
                          <span
                            key={f}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-beige border border-border-warm text-[10.5px] font-medium text-ink"
                          >
                            {f}
                            <button
                              type="button"
                              onClick={() => handleRemoveCategoryFilter(c, f)}
                              aria-label={`Remove filter ${f}`}
                              className="text-taupe hover:text-[#991B1B] leading-none font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                        {(c.filters ?? []).length === 0 && (
                          <span className="text-[10.5px] text-taupe italic">None set</span>
                        )}
                      </div>
                      <div className="flex gap-1.5 max-w-xs">
                        <input
                          placeholder="Add filter (e.g. Silk, Lycra)"
                          value={newCatFilterDraft[c.id] || ''}
                          onChange={(e) =>
                            setNewCatFilterDraft((prev) => ({
                              ...prev,
                              [c.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCategoryFilter(c);
                            }
                          }}
                          className="flex-1 h-7 px-2.5 rounded-lg bg-white border border-border-warm text-[11.5px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddCategoryFilter(c)}
                          className="h-7 px-2.5 rounded-lg bg-navy text-ivory text-[10px] font-semibold uppercase tracking-[0.08em]"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* BRANDS MANAGER */}
            <div className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-serif text-[24px] text-ink">Curated Labels</h2>
                <p className="text-[12px] text-taupe mt-0.5">
                  Add, hide, or remove brands across the storefront and product forms.
                </p>
              </div>

              <form onSubmit={handleCreateBrand} className="space-y-2.5 p-4 rounded-xl bg-beige/70 border border-border-warm/70">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Add New Brand
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Brand name"
                    value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)}
                    className="col-span-2 h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px]"
                  />
                  <input
                    placeholder="Monogram"
                    maxLength={6}
                    value={newBrandMonogram}
                    onChange={(e) => setNewBrandMonogram(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px] uppercase"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Origin (e.g. Curated Authentic · Italy)"
                    value={newBrandOrigin}
                    onChange={(e) => setNewBrandOrigin(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-white border border-border-warm text-[12.5px]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.12em] shrink-0"
                  >
                    Add
                  </button>
                </div>
                <input
                  placeholder="Short description (optional)"
                  value={newBrandDesc}
                  onChange={(e) => setNewBrandDesc(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-white border border-border-warm text-[12.5px]"
                />
              </form>

              <div className="divide-y divide-border-warm/60">
                {brands.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-tile flex items-center justify-center shrink-0 font-serif text-[14px] font-semibold text-ink">
                        {b.monogram}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-ink truncate">{b.name}</p>
                        <p className="text-[11.5px] text-taupe truncate">{b.origin}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBrandActive(b.id)}
                        className={`h-7 px-3 rounded-full text-[10.5px] font-semibold uppercase ${
                          b.active ? 'bg-cta text-ivory' : 'bg-tile text-taupe'
                        }`}
                      >
                        {b.active ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBrand(b.id)}
                        aria-label={`Delete ${b.name}`}
                        className="w-7 h-7 rounded-lg border border-border-warm flex items-center justify-center text-taupe hover:text-[#991B1B] hover:border-[#DC2626]/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-serif text-[24px] text-ink">WhatsApp &amp; Instagram Links</h2>
              <p className="text-[12px] text-taupe mt-0.5">
                Updates the floating WhatsApp &amp; Instagram buttons across the entire storefront immediately.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  WhatsApp Number (with or without +91)
                </span>
                <input
                  value={whatsappDraft}
                  maxLength={24}
                  placeholder="9353466425"
                  onChange={(e) => setWhatsappDraft(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] tabular-nums"
                />
                {buildWhatsAppUrl(whatsappDraft) && (
                  <a
                    href={buildWhatsAppUrl(whatsappDraft)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block text-[11px] font-semibold text-[#128C4A] hover:underline"
                  >
                    Test chat link → {buildWhatsAppUrl(whatsappDraft)}
                  </a>
                )}
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  Instagram Page URL or @Handle
                </span>
                <input
                  value={instagramDraft}
                  maxLength={240}
                  placeholder="https://www.instagram.com/yourhandle/"
                  onChange={(e) => setInstagramDraft(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px]"
                />
                {normalizeInstagramUrl(instagramDraft) && (
                  <a
                    href={normalizeInstagramUrl(instagramDraft)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block text-[11px] font-semibold text-[#B4236C] hover:underline"
                  >
                    Test Instagram link → {normalizeInstagramUrl(instagramDraft)}
                  </a>
                )}
              </label>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const cleanWa = whatsappDraft.replace(/[^0-9+]/g, '').slice(0, 24);
                  const cleanIg = normalizeInstagramUrl(instagramDraft);
                  updateStoreSettings({
                    whatsappNumber: cleanWa,
                    instagramUrl: cleanIg,
                    contactPhone: cleanWa ? `+91 ${cleanWa.replace(/^(\+?91)/, '').slice(0, 5)} ${cleanWa.replace(/^(\+?91)/, '').slice(5)}`.trim() : storeSettings.contactPhone,
                  });
                }}
                className="h-10 px-6 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em] hover:bg-navy"
              >
                Save WhatsApp &amp; Instagram
              </button>
            </div>
          </div>

          <div className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-[24px] text-ink">Invoice &amp; Tax Settings</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  GSTIN (Editable)
                </span>
                <input
                  value={storeSettings.gstin}
                  onChange={(e) => updateStoreSettings({ gstin: e.target.value })}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px]"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  GST Rate (%)
                </span>
                <input
                  type="number"
                  value={storeSettings.taxRatePercent}
                  onChange={(e) =>
                    updateStoreSettings({ taxRatePercent: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  Free Shipping Over (₹)
                </span>
                <input
                  type="number"
                  value={storeSettings.freeShippingThreshold}
                  onChange={(e) =>
                    updateStoreSettings({ freeShippingThreshold: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13px] tabular-nums"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ONE-TIME-USE COUPONS MANAGER */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateCoupon(e)}
            className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-4"
          >
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-bronze">
                Strictly One-Time Use Per Code
              </p>
              <h2 className="mt-0.5 font-serif text-[26px] text-ink leading-tight">
                Create Single-Use Coupon
              </h2>
              <p className="text-[12.5px] text-taupe mt-0.5">
                Each coupon code can only be redeemed once across the entire store. Once used at checkout, the customer’s name, email, order ID, and time are permanently logged below.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <label className="lg:col-span-2 block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Coupon Code *
                </span>
                <input
                  required
                  minLength={3}
                  maxLength={32}
                  placeholder="e.g. VIPFIRST500"
                  value={couponCodeDraft}
                  onChange={(e) =>
                    setCouponCodeDraft(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                    )
                  }
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] font-bold uppercase tracking-[0.06em]"
                />
              </label>

              <label className="block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Discount Type
                </span>
                <select
                  value={couponTypeDraft}
                  onChange={(e) => setCouponTypeDraft(e.target.value as 'percent' | 'flat')}
                  className="mt-1 w-full h-10 px-2.5 rounded-xl bg-white border border-border-warm text-[13px]"
                >
                  <option value="percent">% Percentage Off</option>
                  <option value="flat">₹ Flat Amount Off</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  {couponTypeDraft === 'percent' ? 'Percent (1–95%)' : 'Amount (₹)'}
                </span>
                <input
                  required
                  type="number"
                  min={1}
                  max={couponTypeDraft === 'percent' ? 95 : 100000}
                  value={couponValueDraft}
                  onChange={(e) => setCouponValueDraft(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] tabular-nums"
                />
              </label>

              <label className="block">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Min Order (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={couponMinOrderDraft}
                  onChange={(e) => setCouponMinOrderDraft(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-xl bg-white border border-border-warm text-[13.5px] tabular-nums"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={creatingCoupon}
                className="h-10 px-6 rounded-xl bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em] hover:bg-navy disabled:opacity-50"
              >
                {creatingCoupon ? 'Saving…' : 'Create One-Time Coupon'}
              </button>
              {couponFeedback && (
                <p
                  className={`text-[12.5px] font-medium ${
                    couponFeedback.kind === 'ok' ? 'text-[#128C4A]' : 'text-[#991B1B]'
                  }`}
                >
                  {couponFeedback.text}
                </p>
              )}
            </div>
          </form>

          <div className="bg-ivory border border-border-warm rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-warm/60">
              <div>
                <h3 className="font-serif text-[24px] text-ink">All Coupons &amp; Redemption Log</h3>
                <p className="text-[12px] text-taupe">
                  {coupons.filter((c) => !c.used && c.active).length} available ·{' '}
                  {coupons.filter((c) => c.used).length} redeemed
                </p>
              </div>
              <span className="text-[12px] font-semibold text-ink tabular-nums">
                {coupons.length} total
              </span>
            </div>

            {coupons.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Ticket className="w-9 h-9 text-taupe/60 mx-auto" strokeWidth={1.3} />
                <p className="font-serif text-[22px] text-ink">No coupon codes yet</p>
                <p className="text-[13px] text-taupe">
                  Create a single-use code above and share it with a customer on WhatsApp or Instagram.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-warm/60">
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[15px] font-extrabold tracking-[0.06em] text-ink bg-beige px-2.5 py-0.5 rounded-lg border border-border-warm">
                          {c.code}
                        </span>
                        <span className="text-[12.5px] font-bold text-ink tabular-nums">
                          {c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`}
                        </span>
                        {c.minOrder > 0 && (
                          <span className="text-[11px] text-taupe tabular-nums">
                            · Min {formatINR(c.minOrder)}
                          </span>
                        )}
                        {c.used ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#991B1B] text-[10px] font-bold uppercase tracking-[0.08em]">
                            Used (1/1)
                          </span>
                        ) : c.active ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#128C4A] text-[10px] font-bold uppercase tracking-[0.08em]">
                            Available
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-tile text-taupe text-[10px] font-bold uppercase tracking-[0.08em]">
                            Disabled
                          </span>
                        )}
                      </div>

                      {c.used ? (
                        <p className="text-[12.5px] text-ink/85">
                          Redeemed by <strong>{c.usedByName || 'Customer'}</strong> (
                          <span className="text-navy font-medium">{c.usedByEmail || 'No email'}</span>)
                          {c.usedOrderId ? ` · Order ${c.usedOrderId}` : ''}
                          {c.usedAt
                            ? ` · ${new Date(c.usedAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </p>
                      ) : (
                        <p className="text-[11.5px] text-taupe">
                          Single-use · Not yet redeemed · Created{' '}
                          {new Date(c.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!c.used && (
                        <button
                          type="button"
                          onClick={() => void toggleCouponActive(c.code)}
                          className={`h-8 px-3 rounded-lg text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                            c.active
                              ? 'bg-tile text-ink hover:bg-border-warm'
                              : 'bg-cta text-ivory'
                          }`}
                        >
                          {c.active ? 'Disable' : 'Enable'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteCoupon(c.code)}
                        aria-label={`Delete coupon ${c.code}`}
                        className="h-8 px-2.5 rounded-lg border border-[#DC2626]/30 text-[#991B1B] hover:bg-[#FEE2E2]/60 inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REVIEWS MODERATION */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="bg-ivory border border-border-warm rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border-warm/60">
              <div>
                <h2 className="font-serif text-[24px] text-ink">Customer Reviews</h2>
                <p className="text-[12px] text-taupe mt-0.5">
                  Authentic feedback submitted by verified Google accounts. Remove spam or inappropriate entries here.
                </p>
              </div>
              <span className="text-[12px] font-semibold text-ink tabular-nums">
                {reviews.length} total
              </span>
            </div>

            {reviews.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <MessageSquare className="w-9 h-9 text-taupe/60 mx-auto" strokeWidth={1.3} />
                <p className="font-serif text-[22px] text-ink">No reviews submitted yet</p>
                <p className="text-[13px] text-taupe">
                  As signed-in clients review products, their entries will appear here for moderation.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-warm/60">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-0.5 text-bronze font-bold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-bronze text-bronze" />
                          {rev.rating}.0
                        </span>
                        <span className="font-semibold text-ink">{rev.productName}</span>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-bronze font-semibold uppercase tracking-[0.1em] text-[10px]">
                            <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                          </span>
                        )}
                        {rev.fitFeedback && (
                          <span className="text-taupe">· Fit: {rev.fitFeedback}</span>
                        )}
                      </div>
                      {rev.title && (
                        <p className="font-serif text-[19px] text-ink leading-snug">{rev.title}</p>
                      )}
                      <p className="text-[13px] text-ink/85 leading-relaxed">{rev.body}</p>
                      <p className="text-[11.5px] text-taupe">
                        By {rev.authorName} · {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteReview(rev.id)}
                      className="self-start h-8 px-3 rounded-lg border border-border-warm text-[11px] font-semibold uppercase tracking-[0.1em] text-taupe hover:text-[#991B1B] hover:border-[#DC2626]/40 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
