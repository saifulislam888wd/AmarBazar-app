const formatCurrency = (amount) => Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 });

const OrderReceipt = ({ order, onClose }) => {
  const invoiceNumber = order?._id ? `INV-${order._id.slice(-8).toUpperCase()}` : 'INV-NEW';

  return (
    <div className="print-invoice fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
      <section className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-900 px-6 py-5 text-white">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-orange-300">AmarBazar</p>
            <h1 className="mt-1 text-xl font-bold">Order received</h1>
          </div>
          <button type="button" onClick={onClose} aria-label="Close receipt" className="no-print rounded-lg px-2 py-1 text-xl hover:bg-white/10">×</button>
        </div>

        <div className="space-y-5 p-6" id="order-receipt">
          <div className="rounded-xl bg-emerald-50 p-4 text-emerald-800">
            <p className="font-semibold">Your order has been placed successfully.</p>
            <p className="mt-1 text-sm">Keep this invoice as your purchase receipt.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-slate-400">Invoice</p><p className="font-semibold text-slate-800">{invoiceNumber}</p></div>
            <div><p className="text-slate-400">Order date</p><p className="font-semibold text-slate-800">{order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</p></div>
            <div><p className="text-slate-400">Payment</p><p className="font-semibold text-slate-800">{order.paymentMethod}</p></div>
            <div><p className="text-slate-400">Order status</p><p className="font-semibold text-amber-700">{order.orderStatus || 'Processing'}</p></div>
          </div>

          <div className="border-y border-slate-200 py-4">
            <p className="mb-3 text-sm font-semibold text-slate-800">Items</p>
            <div className="space-y-2">
              {order.orderItems?.map((item, index) => (
                <div key={`${item.product}-${index}`} className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-600">{item.name}{item.variantLabel ? ` · ${item.variantLabel}` : ''} × {item.qty} {item.unit || 'piece'}</span>
                  <span className="font-medium text-slate-800">৳{formatCurrency(Number(item.price || 0) * Number(item.qty || 0))}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>৳{formatCurrency(order.subtotal)}</span></div>
            {Number(order.couponDiscount) > 0 && <div className="flex justify-between text-emerald-700"><span>Coupon {order.couponCode}</span><span>- ৳{formatCurrency(order.couponDiscount)}</span></div>}
            {Number(order.taxAmount) > 0 && <div className="flex justify-between text-slate-500"><span>Tax</span><span>৳{formatCurrency(order.taxAmount)}</span></div>}
            <div className="flex justify-between text-slate-500">
              <span>Delivery</span>
              <span>{Number(order.deliveryCharge) === 0 ? 'Free' : `৳${formatCurrency(order.deliveryCharge)}`}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <span>Total payable</span><span>৳{formatCurrency(order.grandTotal)}</span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-700">Delivery address</p>
            <p className="mt-1 text-slate-500">{order.shippingAddress?.address}, {order.shippingAddress?.city}</p>
            <p className="text-slate-500">{order.shippingAddress?.phone}</p>
          </div>
        </div>

        <div className="no-print flex gap-3 border-t border-slate-200 p-4">
          <button type="button" onClick={() => window.print()} className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Print receipt</button>
          <button type="button" onClick={onClose} className="flex-1 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">Continue shopping</button>
        </div>
      </section>
    </div>
  );
};

export default OrderReceipt;
