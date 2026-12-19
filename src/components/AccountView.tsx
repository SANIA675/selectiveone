import React, { useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Heart,
  Lock,
  LogOut,
  MapPin,
  Package,
  PackageCheck,
  RotateCcw,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';
import { OrderStatus } from '../types/store';

const LIFECYCLE_STEPS: OrderStatus[] = [
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

type Tab = 'orders' | 'wishlist' | 'addresses' | 'notifications' | 'profile';

export const AccountView: React.FC = () => {
  const {
    user,
    signInWithGoogle,
    completeUserProfile,
    signOut,
    orders,
    wishlist,
    products,
    toggleWishlist,
    addToCart,
    addresses,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    notifications,
    markNotificationsRead,
    requestReturn,
    setActiveInvoiceOrder,
    navigate,
  } = useStore();

  const [tab, setTab] = useState<Tab>('orders');
  const [gName, setGName] = useState(user.fullName === 'Guest Client' ? '' : user.fullName);
  const [mobile, setMobile] = useState(user.mobile || '');
  const [returnTarget, setReturnTarget] = useState<{ orderId: string; item: string } | null>(null);
  const [returnReason, setReturnReason] = useState('Size exchange needed');
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: '',
    mobile: '',
    line1: '',
    street: '',
    area: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '',
  });

  const wishProducts = products.filter((p) => wishlist.includes(p.id));
  const customerNotifs = notifications.filter((n) => n.audience === 'customer');

  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrForm.fullName || !addrForm.line1 || !/^\d{6}$/.test(addrForm.pinCode)) return;
    saveAddress({ ...addrForm, isDefault: addresses.length === 0 });
    setShowNewAddr(false);
    setAddrForm({
      fullName: '',
      mobile: '',
      line1: '',
      street: '',
      area: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '',
    });
  };

  if (!user.isSignedIn) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="bg-ivory border border-border-warm rounded-3xl p-7 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-beige border border-border-warm mx-auto flex items-center justify-center text-ink">
            <Lock className="w-6 h-6" strokeWidth={1.4} />
          </div>
          <div className="space-y-2">
            <p className="text-[10.5px] font-semibold tracking-[0.22em] uppercase text-taupe">
              Client Account
            </p>
            <h1 className="font-serif text-[32px] leading-tight text-ink">
              Sign in with Google
            </h1>
            <p className="text-[13.5px] text-taupe leading-relaxed">
              Sign in with your Google account to view your orders, track deliveries, download GST invoices, manage saved addresses, and access your wishlist.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleSignIn()}
              className="w-full h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.16em] uppercase hover:bg-navy transition-colors inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.66 0 3.15.57 4.32 1.69l3.24-3.24C17.6 1.66 15.04.6 12 .6 7.36.6 3.35 3.26 1.4 7.14l3.77 2.93C6.06 7.4 8.78 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58l3.67 2.85c2.15-1.98 3.75-4.9 3.75-8.46z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.17 13.93c-.24-.7-.37-1.46-.37-2.23 0-.77.13-1.53.37-2.23L1.4 6.54C.5 8.33 0 10.35 0 12.5s.5 4.17 1.4 5.96l3.77-4.53z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.4c3.24 0 5.96-1.07 7.95-2.9l-3.67-2.85c-1.07.72-2.45 1.15-4.28 1.15-3.22 0-5.94-2.36-6.83-5.03L1.4 16.7C3.35 20.58 7.36 23.4 12 23.4z"
                />
              </svg>
              {signingIn ? 'Opening Google…' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
              className="w-full h-10 text-[11px] font-semibold uppercase tracking-[0.16em] text-taupe hover:text-ink"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border-warm">
        <div>
          <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
            CLIENT ACCOUNT
          </p>
          <h1 className="mt-1 font-serif text-[34px] sm:text-[42px] leading-none text-ink">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1.5 text-[12.5px] text-taupe">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="self-start sm:self-auto h-10 px-5 rounded-full border border-ink/40 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-ink hover:bg-ink hover:text-ivory transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 py-5 overflow-x-auto no-scrollbar">
        {[
          { id: 'orders' as Tab, label: `My Orders (${orders.length})`, icon: Package },
          { id: 'wishlist' as Tab, label: `Wishlist (${wishProducts.length})`, icon: Heart },
          { id: 'addresses' as Tab, label: 'Addresses', icon: MapPin },
          { id: 'notifications' as Tab, label: 'Alerts', icon: Bell },
          { id: 'profile' as Tab, label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id === 'notifications') markNotificationsRead('customer');
              }}
              className={`h-10 px-4 rounded-full text-[11.5px] font-semibold tracking-[0.1em] uppercase inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id
                  ? 'bg-cta text-ivory'
                  : 'bg-tile/75 text-ink hover:bg-ivory'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-6">
          {orders.length === 0 && (
            <div className="bg-ivory border border-border-warm rounded-2xl py-16 px-6 text-center space-y-3">
              <Package className="w-10 h-10 text-taupe/70 mx-auto" strokeWidth={1.3} />
              <p className="font-serif text-[26px] text-ink">No orders yet</p>
              <p className="text-[13.5px] text-taupe max-w-sm mx-auto">
                Your confirmed orders, live shipment tracking, and GST invoices will appear here after checkout.
              </p>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
                className="mt-2 h-11 px-7 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-navy"
              >
                Explore Archive
              </button>
            </div>
          )}
          {orders.map((order) => {
            const currentIdx = LIFECYCLE_STEPS.indexOf(order.status);
            return (
              <section
                key={order.id}
                className="bg-ivory border border-border-warm rounded-2xl p-5 sm:p-7 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-border-warm/70">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-taupe tabular-nums">
                      Order {order.id} · Invoice {order.invoiceNumber}
                    </p>
                    <p className="mt-1 font-serif text-[24px] text-ink">
                      {order.status}
                    </p>
                    <p className="text-[12.5px] text-taupe mt-0.5">
                      {order.courierName
                        ? `${order.courierName} · AWB ${order.trackingNumber}`
                        : `Est. delivery ${order.estimatedDelivery}`}
                    </p>
                  </div>
                  <div className="sm:text-right tabular-nums">
                    <p className="text-[18px] font-bold text-ink">{formatINR(order.total)}</p>
                    <p className="text-[11.5px] text-taupe">
                      {order.paymentMethod} · {order.paymentStatus}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveInvoiceOrder(order)}
                      className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-ink hover:text-bronze underline underline-offset-4"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Invoice PDF
                    </button>
                  </div>
                </div>

                {/* Animated Order Tracking Progress */}
                {currentIdx >= 0 && (() => {
                  const pct =
                    LIFECYCLE_STEPS.length > 1
                      ? (currentIdx / (LIFECYCLE_STEPS.length - 1)) * 100
                      : 0;
                  const isDelivered = order.status === 'Delivered';
                  const isTransit =
                    order.status === 'Shipped' || order.status === 'Out for Delivery';
                  const ActiveIcon = isDelivered
                    ? CheckCircle2
                    : isTransit
                    ? Truck
                    : order.status === 'Packed'
                    ? PackageCheck
                    : Clock;
                  return (
                    <div className="rounded-2xl bg-beige/65 border border-border-warm/80 p-4 sm:p-5 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-ink">
                          <span className="relative flex h-2.5 w-2.5">
                            {!isDelivered && (
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-bronze opacity-75" />
                            )}
                            <span
                              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                                isDelivered ? 'bg-[#15803D]' : 'bg-bronze'
                              }`}
                            />
                          </span>
                          {isDelivered ? 'Delivered' : `Live Status · ${order.status}`}
                        </div>
                        <span className="text-[11px] font-semibold text-taupe tabular-nums">
                          Step {currentIdx + 1} of {LIFECYCLE_STEPS.length}
                        </span>
                      </div>

                      {/* Animated track + floating courier marker */}
                      <div className="relative pt-7 pb-1 mx-2 sm:mx-4">
                        <div
                          className="tracking-parcel-bob absolute top-0 z-20 transition-all duration-700 ease-out"
                          style={{ left: `${pct}%` }}
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shadow-[0_6px_16px_rgba(20,25,31,0.28)] border border-ivory ${
                              isDelivered ? 'bg-[#15803D] text-white' : 'bg-cta text-ivory'
                            }`}
                          >
                            <ActiveIcon className="w-3.5 h-3.5" strokeWidth={2} />
                          </div>
                        </div>

                        <div className="relative h-2 rounded-full bg-ink/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ease-out ${
                              isDelivered ? 'bg-[#15803D]' : 'tracking-fill-shimmer'
                            }`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>

                        {/* Node dots aligned cleanly along track */}
                        <div className="absolute inset-x-0 top-[25px] flex items-center justify-between">
                          {LIFECYCLE_STEPS.map((st, idx) => {
                            const done = idx < currentIdx;
                            const current = idx === currentIdx;
                            return (
                              <div
                                key={st}
                                className={`relative w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all duration-500 ${
                                  done
                                    ? isDelivered
                                      ? 'bg-[#15803D] text-white'
                                      : 'bg-cta text-ivory'
                                    : current
                                    ? `${isDelivered ? 'bg-[#15803D]' : 'bg-bronze tracking-beacon'} ring-2 ring-ivory`
                                    : 'bg-ivory border-2 border-ink/20'
                                }`}
                              >
                                {done && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Step Labels */}
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center pt-1">
                        {LIFECYCLE_STEPS.map((st, idx) => {
                          const done = idx <= currentIdx;
                          const current = idx === currentIdx;
                          return (
                            <div
                              key={st}
                              className="tracking-step-in flex flex-col items-center gap-0.5"
                              style={{ animationDelay: `${idx * 70}ms` }}
                            >
                              <span
                                className={`text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.06em] leading-tight ${
                                  current
                                    ? isDelivered
                                      ? 'text-[#15803D]'
                                      : 'text-bronze'
                                    : done
                                    ? 'text-ink'
                                    : 'text-taupe/65'
                                }`}
                              >
                                {st}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Activity Log */}
                      {order.timeline && order.timeline.length > 0 && (
                        <div className="pt-3 border-t border-border-warm/60 space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-taupe">
                            Shipment Activity
                          </p>
                          <div className="space-y-1.5">
                            {[...order.timeline].reverse().slice(0, 4).map((ev, idx) => (
                              <div
                                key={`${ev.status}-${idx}`}
                                className="tracking-step-in flex items-start justify-between gap-3 text-[12px]"
                                style={{ animationDelay: `${idx * 65}ms` }}
                              >
                                <div className="flex items-start gap-2 min-w-0">
                                  <span
                                    className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                      idx === 0 ? 'bg-bronze' : 'bg-ink/30'
                                    }`}
                                  />
                                  <p className="text-ink/85 leading-snug">
                                    <span className="font-semibold text-ink">{ev.status}</span>
                                    {ev.note ? ` — ${ev.note}` : ''}
                                  </p>
                                </div>
                                <span className="text-[10.5px] text-taupe shrink-0 tabular-nums">
                                  {ev.timestamp}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Items */}
                <div className="divide-y divide-border-warm/60">
                  {order.items.map((item) => (
                    <div key={item.sku} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-14 rounded-lg bg-tile overflow-hidden shrink-0 flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${
                              item.image.endsWith('.png') ? 'object-contain p-1' : 'object-cover'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-ink truncate">
                            {item.brandName} — {item.name}
                          </p>
                          <p className="text-[11.5px] text-taupe">
                            Size {item.size} · {item.colorName} · Qty {item.quantity}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[13px] font-semibold text-ink tabular-nums">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                        {order.status === 'Delivered' && (
                          <button
                            type="button"
                            onClick={() =>
                              setReturnTarget({ orderId: order.id, item: item.name })
                            }
                            className="text-[11px] font-semibold uppercase tracking-[0.1em] text-bronze hover:underline inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Return
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          {returnTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-ink/45" onClick={() => setReturnTarget(null)} />
              <div className="relative bg-ivory border border-border-warm rounded-2xl p-6 w-full max-w-md z-10 space-y-4">
                <h3 className="font-serif text-[24px] text-ink">Request Return</h3>
                <p className="text-[13px] text-taupe">
                  {returnTarget.orderId} · {returnTarget.item}
                </p>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-white border border-border-warm text-[13.5px]"
                >
                  <option>Size exchange needed</option>
                  <option>Colour different from expectation</option>
                  <option>Item damaged during transit</option>
                  <option>Changed my mind</option>
                </select>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setReturnTarget(null)}
                    className="flex-1 h-10 rounded-full border border-border-warm text-[11.5px] font-semibold uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      requestReturn(returnTarget.orderId, returnTarget.item, returnReason);
                      setReturnTarget(null);
                    }}
                    className="flex-1 h-10 rounded-full bg-cta text-ivory text-[11.5px] font-semibold uppercase"
                  >
                    Submit Request
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WISHLIST TAB */}
      {tab === 'wishlist' && (
        <div>
          {wishProducts.length === 0 ? (
            <div className="bg-ivory border border-border-warm rounded-2xl py-16 text-center">
              <p className="font-serif text-[24px] text-ink">No saved pieces yet</p>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all', brandId: 'all' })}
                className="mt-5 h-10 px-6 rounded-full bg-cta text-ivory text-[11px] font-semibold tracking-[0.16em] uppercase"
              >
                Explore Archive
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {wishProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-ivory border border-border-warm rounded-2xl p-4 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate('product', { productId: p.id })}
                    className="w-20 h-24 rounded-xl bg-tile shrink-0 overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={p.image}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${
                        p.image.endsWith('.png') ? 'object-contain p-1.5' : 'object-cover'
                      }`}
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe">
                        {p.brandName}
                      </p>
                      <p className="font-serif text-[19px] text-ink leading-tight truncate">
                        {p.name}
                      </p>
                      <p className="text-[13px] font-semibold text-ink tabular-nums mt-0.5">
                        {formatINR(p.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          const firstAvailable = p.variants.find((v) => v.stock > 0);
                          if (firstAvailable) addToCart(p, firstAvailable.size, true);
                        }}
                        className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink underline underline-offset-4 hover:text-bronze"
                      >
                        Move to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        className="text-[11px] text-taupe hover:text-ink"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewAddr((s) => !s)}
              className="h-10 px-5 rounded-full bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em]"
            >
              {showNewAddr ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {showNewAddr && (
            <form
              onSubmit={handleSaveAddr}
              className="bg-ivory border border-border-warm rounded-2xl p-6 grid sm:grid-cols-2 gap-3.5"
            >
              <input required placeholder="Full name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <input required placeholder="Mobile number" value={addrForm.mobile} onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <input required placeholder="House / Flat / Building" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px] sm:col-span-2" />
              <input placeholder="Street / Area" value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <input required placeholder="6-digit PIN code" value={addrForm.pinCode} onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[13.5px]" />
              <button type="submit" className="sm:col-span-2 h-11 rounded-full bg-cta text-ivory text-[11.5px] font-semibold uppercase tracking-[0.16em]">
                Save Delivery Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="bg-ivory border border-border-warm rounded-2xl py-14 text-center text-[13.5px] text-taupe">
              No saved addresses yet. Add one here or during checkout.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-ivory border border-border-warm rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-ink">{addr.fullName}</p>
                      {addr.isDefault && (
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-bronze inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-ink/80 mt-1.5 leading-relaxed">
                      {addr.line1}, {addr.street}
                      <br />
                      {addr.city}, {addr.state} — {addr.pinCode}
                    </p>
                    <p className="text-[12px] text-taupe mt-1 tabular-nums">+91 {addr.mobile}</p>
                  </div>
                  <div className="flex items-center gap-4 pt-3 border-t border-border-warm/60 text-[11px] font-semibold uppercase tracking-[0.12em]">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="text-ink hover:text-bronze"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteAddress(addr.id)}
                      className="text-taupe hover:text-[#991B1B] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {tab === 'notifications' && (
        <div className="bg-ivory border border-border-warm rounded-2xl divide-y divide-border-warm/70">
          {customerNotifs.length === 0 ? (
            <p className="p-10 text-center text-taupe text-[13.5px]">No notifications yet.</p>
          ) : (
            customerNotifs.map((n) => (
              <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-[14px] text-ink">{n.title}</p>
                  <p className="text-[13px] text-taupe mt-0.5">{n.body}</p>
                </div>
                <span className="text-[11px] text-taupe shrink-0">{n.timestamp}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* PROFILE TAB (Real Firebase Google-only Sign-In + First-Time Profile Setup) */}
      {tab === 'profile' && (
        <div className="max-w-lg bg-ivory border border-border-warm rounded-2xl p-6 sm:p-8 space-y-5">
          {!user.isSignedIn ? (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-[28px] text-ink">Continue with Google</h2>
                <p className="text-[13px] text-taupe mt-1 leading-relaxed">
                  Sign in securely with Google to save your orders, wishlist, delivery addresses, and invoices permanently in your Cloud Firestore account.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.16em] uppercase hover:bg-navy transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-border-warm">
                <div className="w-12 h-12 rounded-full bg-cta text-ivory flex items-center justify-center font-serif text-[20px]">
                  {user.avatarInitials}
                </div>
                <div>
                  <p className="font-semibold text-ink">{user.fullName}</p>
                  <p className="text-[12.5px] text-taupe">{user.email}</p>
                </div>
              </div>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  Full Name
                </span>
                <input
                  value={gName || user.fullName}
                  onChange={(e) => setGName(e.target.value)}
                  className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[14px]"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  Mobile Number
                </span>
                <input
                  value={mobile || user.mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="98450XXXXX"
                  className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/80 border border-border-warm text-[14px] tabular-nums"
                />
              </label>
              <button
                type="button"
                onClick={() => completeUserProfile(gName || user.fullName, mobile || user.mobile)}
                className="w-full h-11 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase"
              >
                Save Profile
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full h-11 rounded-full border border-border-warm text-ink text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:border-ink inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
};
