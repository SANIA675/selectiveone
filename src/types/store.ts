export type RouteView =
  | 'home'
  | 'shop'
  | 'product'
  | 'lookbook'
  | 'story'
  | 'size-guide'
  | 'account'
  | 'orders'
  | 'admin'
  | 'search';

export type CategorySlug = string;

export type CategoryIconKey =
  | 't-shirts'
  | 'shirts'
  | 'hoodies'
  | 'bottoms'
  | 'accessories'
  | 'polos'
  | 'footwear'
  | 'outerwear';

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconKey: CategoryIconKey;
  active: boolean;
  order: number;
  filters?: string[];
}

export type SizeCode =
  | 'S'
  | 'M'
  | 'L'
  | 'XL'
  | 'XXL'
  | '30'
  | '32'
  | '34'
  | '36'
  | '38';

export type ShopSortOption =
  | 'default'
  | 'new-arrivals'
  | 'best-sellers'
  | 'price-asc'
  | 'price-desc';

export type OrderStatus =
  | 'Payment Pending'
  | 'Payment Failed'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Return Requested'
  | 'Returned'
  | 'Refunded';

export interface Brand {
  id: string;
  name: string;
  slug: string;
  monogram: string;
  description: string;
  origin: string;
  active: boolean;
}

export interface ProductVariant {
  size: SizeCode;
  color: string;
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  name: string;
  shortLabel: string;
  brandId: string;
  brandName: string;
  category: CategorySlug;
  colorName: string;
  colorHex: string;
  price: number;
  originalPrice?: number;
  image: string;
  gallery: string[];
  description: string;
  specLine: string;
  gsm?: string;
  fit: string;
  fabric: string;
  fabricTag?: string;
  care: string;
  sku: string;
  featured: boolean;
  newArrival: boolean;
  bestSeller?: boolean;
  active: boolean;
  onRail: boolean;
  railOrder: number;
  variants: ProductVariant[];
}

export interface Coupon {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  active: boolean;
  used: boolean;
  usedByUid?: string;
  usedByName?: string;
  usedByEmail?: string;
  usedOrderId?: string;
  usedAt?: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  brandName: string;
  colorName: string;
  colorHex: string;
  size: SizeCode;
  price: number;
  originalPrice?: number;
  quantity: number;
  image: string;
  sku: string;
}

export interface Address {
  id: string;
  fullName: string;
  mobile: string;
  line1: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
  instructions?: string;
  coords?: { lat: number; lng: number };
  isDefault: boolean;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface OrderItem {
  productId: string;
  brandName: string;
  name: string;
  sku: string;
  size: SizeCode;
  colorName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  image: string;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  address: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shipping: number;
  taxAmount: number;
  taxRatePercent: number;
  total: number;
  paymentMethod: 'Razorpay UPI' | 'Card' | 'Net Banking' | 'Wallet' | 'Sandbox Test';
  paymentReference: string;
  paymentStatus: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
  status: OrderStatus;
  courierName?: string;
  trackingNumber?: string;
  estimatedDelivery: string;
  createdAt: string;
  timeline: OrderTimelineEvent[];
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  productName: string;
  reason: string;
  status: 'Requested' | 'Approved' | 'Refunded';
  createdAt: string;
}

export interface StoreNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  audience: 'customer' | 'admin';
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  size: SizeCode;
  delta: number;
  newStock: number;
  reason: string;
  timestamp: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  avatarInitials: string;
  registeredAt: string;
  profileCompleted: boolean;
  isSignedIn: boolean;
  isAdmin?: boolean;
  emailVerified?: boolean;
}

export interface RailSettings {
  kicker: string;
  heading: string;
  enabled: boolean;
}

export interface StoreSettings {
  businessName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  gstin: string;
  taxRatePercent: number;
  freeShippingThreshold: number;
  shippingFee: number;
  whatsappNumber?: string;
  instagramUrl?: string;
}

export type FitFeedback = 'Runs Small' | 'True to Size' | 'Runs Large' | '';

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  ownerUid: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  fitFeedback: FitFeedback;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}
