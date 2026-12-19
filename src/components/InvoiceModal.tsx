import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seed';
import { BrandWordmark } from './Icons';

/** Deterministic Code-39-style vector barcode derived from order ID */
const OrderBarcode: React.FC<{ value: string }> = ({ value }) => {
  const bars: { x: number; w: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    for (let b = 0; b < 5; b++) {
      const wide = ((code >> b) & 1) === 1;
      const w = wide ? 3 : 1.4;
      bars.push({ x: cursor, w });
      cursor += w + (b % 2 === 0 ? 1.4 : 2.2);
    }
  }
  return (
    <div className="inline-flex flex-col items-center">
      <svg
        width={Math.min(220, cursor)}
        height="42"
        viewBox={`0 0 ${cursor} 42`}
        className="text-ink"
        aria-label={`Barcode ${value}`}
      >
        {bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.w} height={42} fill="currentColor" />
        ))}
      </svg>
      <span className="text-[10px] tracking-[0.22em] text-taupe mt-1 tabular-nums">
        {value}
      </span>
    </div>
  );
};

export const InvoiceModal: React.FC = () => {
  const { activeInvoiceOrder, setActiveInvoiceOrder, storeSettings } = useStore();
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    if (!activeInvoiceOrder) return;
    const verificationPayload = `https://selectiveone.in/verify/${encodeURIComponent(
      activeInvoiceOrder.invoiceNumber
    )}?ref=${encodeURIComponent(activeInvoiceOrder.id)}`;
    QRCode.toDataURL(verificationPayload, {
      margin: 1,
      width: 112,
      color: { dark: '#171717', light: '#FFFFFF' },
    })
      .then((url) => setQrUrl(url))
      .catch(() => setQrUrl(''));
  }, [activeInvoiceOrder]);

  if (!activeInvoiceOrder) return null;
  const order = activeInvoiceOrder;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6">
      <div className="fixed inset-0 bg-ink/55" onClick={() => setActiveInvoiceOrder(null)} />
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl border border-border-warm overflow-hidden flex flex-col z-10">
        {/* Toolbar */}
        <div className="px-5 py-3.5 bg-beige border-b border-border-warm flex items-center justify-between print:hidden">
          <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-ink">
            Tax Invoice · {order.invoiceNumber}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-full bg-cta text-ivory text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:bg-navy"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setActiveInvoiceOrder(null)}
              aria-label="Close invoice"
              className="w-9 h-9 flex items-center justify-center text-ink"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div id="printable-invoice" className="p-6 sm:p-10 overflow-y-auto bg-white text-ink space-y-6">
          {/* Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-ink/15">
            <div>
              <BrandWordmark compact />
              <p className="text-[11.5px] text-taupe mt-3 max-w-xs leading-relaxed">
                {storeSettings.address}
                <br />
                {storeSettings.contactEmail} · {storeSettings.contactPhone}
                <br />
                GSTIN: {storeSettings.gstin}
              </p>
            </div>
            <div className="sm:text-right text-[12px] space-y-1 tabular-nums">
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-ink">
                Retail Tax Invoice
              </p>
              <p>Invoice No: <strong>{order.invoiceNumber}</strong></p>
              <p>Order ID: <strong>{order.id}</strong></p>
              <p>
                Date:{' '}
                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              <p>Payment: {order.paymentMethod} ({order.paymentStatus})</p>
            </div>
          </div>

          {/* Customer Details */}
          <div className="grid sm:grid-cols-2 gap-6 text-[12.5px]">
            <div>
              <p className="text-[10.5px] font-bold tracking-[0.18em] uppercase text-taupe mb-1">
                Billed &amp; Shipped To
              </p>
              <p className="font-semibold text-ink">{order.customerName}</p>
              <p className="text-ink/80 mt-0.5 leading-relaxed">
                {order.address.line1}, {order.address.street}
                <br />
                {order.address.area}, {order.address.city}, {order.address.state} — {order.address.pinCode}
              </p>
              <p className="text-ink/80 mt-1 tabular-nums">Mobile: {order.customerMobile}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10.5px] font-bold tracking-[0.18em] uppercase text-taupe mb-1">
                Payment Reference
              </p>
              <p className="text-ink/90 font-mono text-[11.5px]">{order.paymentReference}</p>
              <p className="text-ink/80 mt-1">
                Fulfilment Status: <strong>{order.status}</strong>
              </p>
              {order.courierName && (
                <p className="text-ink/80 mt-0.5">
                  {order.courierName} · {order.trackingNumber}
                </p>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-y border-ink/20 text-[10px] uppercase tracking-[0.14em] text-taupe">
                  <th className="py-2.5 pr-2">#</th>
                  <th className="py-2.5 pr-3">Item &amp; SKU</th>
                  <th className="py-2.5 pr-3">Size / Colour</th>
                  <th className="py-2.5 pr-3 text-right">Qty</th>
                  <th className="py-2.5 pr-3 text-right">Unit Price</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm/60 tabular-nums">
                {order.items.map((item, idx) => (
                  <tr key={item.sku}>
                    <td className="py-3 pr-2 text-taupe">{idx + 1}</td>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-ink">
                        {item.brandName} — {item.name}
                      </p>
                      <p className="text-[10.5px] text-taupe">{item.sku}</p>
                    </td>
                    <td className="py-3 pr-3 text-ink/80">
                      {item.size} / {item.colorName}
                    </td>
                    <td className="py-3 pr-3 text-right">{item.quantity}</td>
                    <td className="py-3 pr-3 text-right">{formatINR(item.unitPrice)}</td>
                    <td className="py-3 text-right font-semibold">
                      {formatINR(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals + Barcode + Verification QR */}
          <div className="flex flex-col-reverse sm:flex-row items-start sm:items-end justify-between gap-6 pt-4 border-t border-ink/15">
            <div className="flex items-center gap-5">
              {qrUrl && (
                <div className="text-center">
                  <img
                    src={qrUrl}
                    alt={`Verification QR for ${order.invoiceNumber}`}
                    className="w-20 h-20 border border-border-warm p-0.5 rounded"
                  />
                  <p className="text-[9px] uppercase tracking-[0.14em] text-taupe mt-1">
                    Verify Order
                  </p>
                </div>
              )}
              <OrderBarcode value={order.id} />
            </div>

            <div className="w-full sm:w-64 space-y-1.5 text-[12.5px] tabular-nums">
              <div className="flex justify-between text-ink/80">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-bronze">
                  <span>Discount</span>
                  <span>-{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink/80">
                <span>Shipping</span>
                <span>{order.shipping === 0 ? 'Complimentary' : formatINR(order.shipping)}</span>
              </div>
              <div className="flex justify-between text-ink/80">
                <span>Includes GST ({order.taxRatePercent}%)</span>
                <span>{formatINR(order.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-[15px] font-bold text-ink pt-2 border-t border-ink/20">
                <span>Grand Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-taupe pt-4 border-t border-border-warm/60 leading-relaxed">
            Thank you for choosing SELECTIVE ONE. Unworn garments with original tags may be returned within 7 days of delivery. This is a computer-generated invoice with configurable tax parameters.
          </p>
        </div>
      </div>
    </div>
  );
};
