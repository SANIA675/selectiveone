import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  LocateFixed,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';
import { Address, Order } from '../types/store';

export const CheckoutModal: React.FC = () => {
  const {
    checkoutOpen,
    setCheckoutOpen,
    cart,
    cartSubtotal,
    storeSettings,
    user,
    addresses,
    saveAddress,
    placeOrder,
    validateCoupon,
    redeemCoupon,
    signInWithGoogle,
    setActiveInvoiceOrder,
    navigate,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fullName, setFullName] = useState(defaultAddr?.fullName || user.fullName || '');
  const [mobile, setMobile] = useState(defaultAddr?.mobile || user.mobile || '');
  const [line1, setLine1] = useState(defaultAddr?.line1 || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [area, setArea] = useState(defaultAddr?.area || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Bengaluru');
  const [stateName, setStateName] = useState(defaultAddr?.state || 'Karnataka');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || '');
  const [landmark, setLandmark] = useState(defaultAddr?.landmark || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | undefined>(defaultAddr?.coords);
  const [locStatus, setLocStatus] = useState<string>('');
  const [promoCode, setPromoCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    type: 'percent' | 'flat';
    value: number;
  } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('Razorpay UPI');
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [processing, setProcessing] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Sync recipient defaults whenever user signs in or saved addresses hydrate
  useEffect(() => {
    if (!user.isSignedIn) return;
    const addr = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (addr) {
      setFullName((prev) => prev || addr.fullName || user.fullName || '');
      setMobile((prev) => prev || addr.mobile || user.mobile || '');
      setLine1((prev) => prev || addr.line1 || '');
      setStreet((prev) => prev || addr.street || '');
      setArea((prev) => prev || addr.area || '');
      setCity((prev) => prev || addr.city || 'Bengaluru');
      setStateName((prev) => prev || addr.state || 'Karnataka');
      setPinCode((prev) => prev || addr.pinCode || '');
      setLandmark((prev) => prev || addr.landmark || '');
    } else {
      setFullName((prev) => prev || user.fullName || '');
      setMobile((prev) => prev || user.mobile || '');
    }
  }, [user.isSignedIn, user.fullName, user.mobile, addresses]);

  if (!checkoutOpen) return null;

  const shipping =
    cartSubtotal - discountApplied >= storeSettings.freeShippingThreshold
      ? 0
      : cartSubtotal > 0
      ? storeSettings.shippingFee
      : 0;
  const total = Math.max(0, cartSubtotal - discountApplied + shipping);

  const handleClose = () => {
    setCheckoutOpen(false);
    setError('');
    setPromoFeedback(null);
    setStep(1);
    setPlacedOrder(null);
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setLocStatus('Geolocation unavailable. Please enter address manually.');
      return;
    }
    setLocStatus('Locating…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocStatus(
          `Pinned (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => {
        setLocStatus('Location permission declined. Manual address entry works normally.');
      },
      { timeout: 6000 }
    );
  };

  const handleAddressNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) return setError('Please enter recipient full name.');
    if (!/^[6-9]\d{9}$/.test(mobile.trim()))
      return setError('Enter a valid 10-digit Indian mobile number.');
    if (!line1.trim() || !city.trim() || !stateName.trim())
      return setError('House/flat, city, and state are required.');
    if (!/^\d{6}$/.test(pinCode.trim()))
      return setError('Enter a valid 6-digit Indian PIN code.');
    setError('');
    setStep(2);
  };

  const applyPromo = async () => {
    const raw = promoCode.trim();
    if (!raw) {
      setPromoFeedback({ kind: 'err', text: 'Enter your one-time coupon code.' });
      return;
    }
    setPromoLoading(true);
    setPromoFeedback(null);
    setError('');
    try {
      const res = await validateCoupon(raw, cartSubtotal);
      if (!res.ok || !res.coupon || res.discount === undefined) {
        setAppliedCoupon(null);
        setDiscountApplied(0);
        setPromoFeedback({ kind: 'err', text: res.error || 'Invalid coupon code.' });
        return;
      }
      setAppliedCoupon({
        code: res.coupon.code,
        type: res.coupon.type,
        value: res.coupon.value,
      });
      setDiscountApplied(res.discount);
      setPromoCode(res.coupon.code);
      setPromoFeedback({
        kind: 'ok',
        text: `${res.coupon.code} applied · You save ${formatINR(res.discount)} (single-use)`,
      });
    } finally {
      setPromoLoading(false);
    }
  };

  const removePromo = () => {
    setAppliedCoupon(null);
    setDiscountApplied(0);
    setPromoCode('');
    setPromoFeedback(null);
  };

  const handlePay = async () => {
    setProcessing(true);
    setError('');

    // Re-verify one-time coupon right before placing order
    if (appliedCoupon) {
      const recheck = await validateCoupon(appliedCoupon.code, cartSubtotal);
      if (!recheck.ok || !recheck.coupon) {
        setProcessing(false);
        setAppliedCoupon(null);
        setDiscountApplied(0);
        setError(recheck.error || 'This coupon is no longer available.');
        setStep(2);
        return;
      }
    }

    const savedAddress: Address = saveAddress({
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      line1: line1.trim(),
      street: street.trim() || line1.trim(),
      area: area.trim() || city.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pinCode: pinCode.trim(),
      landmark: landmark.trim(),
      coords,
      isDefault: true,
    });

    const usedCouponCode = appliedCoupon?.code;
    const usedDiscount = discountApplied;

    window.setTimeout(async () => {
      const result = placeOrder({
        address: savedAddress,
        paymentMethod,
        discountAmount: usedDiscount,
        couponCode: usedCouponCode,
      });
      if (!result.ok || !result.order) {
        setProcessing(false);
        setError(result.error || 'Order could not be completed.');
        return;
      }
      if (usedCouponCode) {
        await redeemCoupon(usedCouponCode, result.order.id, savedAddress.fullName);
        setAppliedCoupon(null);
        setDiscountApplied(0);
        setPromoCode('');
        setPromoFeedback(null);
      }
      setProcessing(false);
      setPlacedOrder(result.order);
      setStep(4);
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0 bg-ink/50" onClick={handleClose} />
      <div className="relative w-full max-w-xl max-h-[92vh] bg-ivory rounded-t-3xl sm:rounded-2xl border border-border-warm flex flex-col overflow-hidden z-10">
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-border-warm flex items-center justify-between bg-beige/70">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.2em] uppercase text-taupe">
              {!user.isSignedIn
                ? 'Checkout · Account Required'
                : step === 4
                ? 'Order Confirmed'
                : `Checkout · Step ${step} of 3`}
            </p>
            <h2 className="font-serif text-[26px] leading-tight text-ink">
              {!user.isSignedIn && 'Sign in to Checkout'}
              {user.isSignedIn && step === 1 && 'Delivery Address'}
              {user.isSignedIn && step === 2 && 'Order Summary'}
              {user.isSignedIn && step === 3 && 'Sandbox Payment'}
              {user.isSignedIn && step === 4 && 'Thank You'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close checkout"
            className="w-10 h-10 flex items-center justify-center text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-[#FEE2E2]/80 border border-[#DC2626]/30 text-[12.5px] font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          {!user.isSignedIn ? (
            <div className="py-6 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-beige border border-border-warm mx-auto flex items-center justify-center text-ink">
                <Lock className="w-6 h-6" strokeWidth={1.4} />
              </div>
              <div className="max-w-sm mx-auto space-y-2">
                <h3 className="font-serif text-[26px] leading-tight text-ink">
                  Sign in with Google to continue checkout
                </h3>
                <p className="text-[13.5px] text-taupe leading-relaxed">
                  Your shopping bag ({cart.reduce((s, i) => s + i.quantity, 0)} piece{cart.reduce((s, i) => s + i.quantity, 0) === 1 ? '' : 's'} · {formatINR(total)}) is saved. Sign in so we can link your order, delivery address, and GST invoice to your account.
                </p>
              </div>
              <div className="max-w-xs mx-auto space-y-3 pt-1">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={async () => {
                    setSigningIn(true);
                    setError('');
                    try {
                      await signInWithGoogle();
                    } finally {
                      setSigningIn(false);
                    }
                  }}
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
                  onClick={handleClose}
                  className="w-full h-10 text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe hover:text-ink"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : step === 1 && (
            <form id="checkout-addr-form" onSubmit={handleAddressNext} className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-beige border border-border-warm">
                <div className="flex items-center gap-2.5 text-[12.5px] text-ink">
                  <MapPin className="w-4 h-4 text-bronze shrink-0" />
                  <span>{locStatus || 'Optional GPS pin for courier accuracy'}</span>
                </div>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:text-bronze shrink-0"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  Pin
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    Full Name *
                  </span>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rohan Deshmukh"
                    className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    Mobile (+91) *
                  </span>
                  <input
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="98450XXXXX"
                    className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink tabular-nums"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                  House / Flat / Building *
                </span>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="14B, Lavelle Residences"
                  className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                />
              </label>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    Street / Area
                  </span>
                  <input
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Indiranagar"
                    className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    Landmark (Optional)
                  </span>
                  <input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Metro"
                    className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    City *
                  </span>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full h-11 px-3 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    State *
                  </span>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="mt-1 w-full h-11 px-3 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
                    PIN Code *
                  </span>
                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="560001"
                    className="mt-1 w-full h-11 px-3 rounded-xl bg-white/70 border border-border-warm text-[14px] text-ink focus:outline-none focus:border-ink tabular-nums"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy mt-2"
              >
                Continue to Summary
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="divide-y divide-border-warm/70 border-y border-border-warm/70">
                {cart.map((item) => (
                  <div key={`${item.productId}-${item.size}`} className="py-3 flex justify-between gap-4 text-[13.5px]">
                    <div>
                      <p className="font-medium text-ink">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-[11.5px] text-taupe">
                        {item.brandName} · {item.colorName} · Size {item.size}
                      </p>
                    </div>
                    <span className="font-semibold text-ink tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {appliedCoupon ? (
                  <div className="h-11 px-3.5 rounded-xl bg-[#ECFDF5] border border-[#128C4A]/30 flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[#128C4A]">
                      Coupon {appliedCoupon.code} applied (
                      {appliedCoupon.type === 'percent'
                        ? `${appliedCoupon.value}% OFF`
                        : `${formatINR(appliedCoupon.value)} OFF`}
                      ) · One-Time Use
                    </span>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#991B1B] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="Enter one-time coupon code"
                      className="flex-1 h-10 px-3.5 rounded-xl bg-white/70 border border-border-warm text-[13px] uppercase text-ink focus:outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      disabled={promoLoading}
                      onClick={() => void applyPromo()}
                      className="h-10 px-4 rounded-xl border border-ink text-[11px] font-semibold uppercase tracking-[0.14em] text-ink hover:bg-ink hover:text-ivory disabled:opacity-50"
                    >
                      {promoLoading ? 'Checking…' : 'Apply'}
                    </button>
                  </div>
                )}
                {promoFeedback && (
                  <p
                    className={`text-[12px] font-medium ${
                      promoFeedback.kind === 'ok' ? 'text-[#128C4A]' : 'text-[#991B1B]'
                    }`}
                  >
                    {promoFeedback.text}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-[13.5px] tabular-nums bg-beige p-4 rounded-xl border border-border-warm/70">
                <div className="flex justify-between text-ink/80">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                {discountApplied > 0 && (
                  <div className="flex justify-between text-[#128C4A] font-semibold">
                    <span>Coupon ({appliedCoupon?.code || 'PROMO'})</span>
                    <span>-{formatINR(discountApplied)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink/80">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'Complimentary' : formatINR(shipping)}</span>
                </div>
                <div className="flex justify-between font-bold text-ink text-[15px] pt-2 border-t border-border-warm">
                  <span>Payable Total</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 px-6 rounded-full border border-border-warm text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy"
                >
                  Choose Payment
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-beige border border-bronze/40 text-[12px] text-ink/85 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-bronze shrink-0 mt-0.5" />
                <span>
                  <strong>Razorpay Sandbox / Test Mode:</strong> No real money is charged. Connect live server-side Razorpay keys when deploying to production.
                </span>
              </div>

              <div className="space-y-2.5">
                {(
                  ['Razorpay UPI', 'Card', 'Net Banking', 'Wallet'] as Order['paymentMethod'][]
                ).map((method) => (
                  <label
                    key={method}
                    className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === method
                        ? 'bg-white border-ink'
                        : 'bg-white/50 border-border-warm hover:border-ink/50'
                    }`}
                  >
                    <span className="text-[14px] font-medium text-ink">{method}</span>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      className="accent-[#14191F]"
                    />
                  </label>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-12 px-6 rounded-full border border-border-warm text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handlePay}
                  className="flex-1 h-12 rounded-full bg-cta text-ivory text-[12px] font-semibold tracking-[0.18em] uppercase hover:bg-navy disabled:opacity-60 tabular-nums"
                >
                  {processing ? 'Verifying…' : `Pay ${formatINR(total)}`}
                </button>
              </div>
            </div>
          )}

          {step === 4 && placedOrder && (
            <div className="py-4 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-ink mx-auto" strokeWidth={1.4} />
              <div>
                <p className="font-serif text-[28px] text-ink">Order Confirmed</p>
                <p className="text-[13px] text-taupe mt-1 tabular-nums">
                  Order ID: <strong className="text-ink">{placedOrder.id}</strong>
                </p>
                <p className="text-[12.5px] text-taupe mt-1">
                  Invoice {placedOrder.invoiceNumber} generated · Est. delivery {placedOrder.estimatedDelivery}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveInvoiceOrder(placedOrder);
                    handleClose();
                  }}
                  className="h-12 rounded-full border border-ink text-ink text-[11.5px] font-semibold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2 hover:bg-ink hover:text-ivory"
                >
                  <FileText className="w-4 h-4" />
                  View Tax Invoice
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate('account');
                  }}
                  className="h-12 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-navy"
                >
                  Track Order
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
