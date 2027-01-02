const formatCurrency = (amount) =>
  `৳${Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;

const formatDate = (date) => {
  if (!date) return '—';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '—' : parsedDate.toLocaleDateString('en-BD');
};

export default function Invoice({ order, customer, onClose }) {
  if (!order) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
        <section role="alert" className="rounded-xl bg-white p-6 text-sm text-slate-700 shadow-xl">
          Invoice details are unavailable.
          {onClose && (
            <button type="button" onClick={onClose} className="ml-4 font-semibold text-orange-600">
              Close
            </button>
          )}
        </section>
      </div>
    );
  }

  const invoiceNumber = order._id
    ? `INV-${String(order._id).slice(-8).toUpperCase()}`
    : 'INV-NEW';
  const orderNumber = order.orderNumber || order._id || '—';
  const customerName = order.user?.name || order.customer?.name || order.shipping_name || customer?.name || 'Customer';
  const customerEmail = order.user?.email || order.customer?.email || customer?.email || '';
  const customerPhone = order.shippingAddress?.phone || order.user?.phone || customer?.phone || '';
  const address = order.shippingAddress || {};
  const items = Array.isArray(order.orderItems) ? order.orderItems : [];

  return (
    <div className="print-invoice fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6 print:static print:block print:overflow-visible print:bg-white print:p-0">
      <section className="my-auto max-h-[95vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:shadow-none">
        <div className="print:hidden mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">AmarBazar</p>
            <h1 className="mt-1 text-lg font-bold text-gray-900">Order #{String(orderNumber).slice(-8).toUpperCase()}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Print invoice
            </button>
            {onClose && (
              <button type="button" onClick={onClose} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600">
                Close
              </button>
            )}
          </div>
        </div>

        <div id="order-invoice" className="overflow-hidden border border-gray-200 bg-white">
          <div className="p-5 sm:p-8">
            <header className="flex flex-col justify-between gap-5 border-b border-gray-200 pb-6 sm:flex-row sm:items-start">
              <div>
                <p className="text-2xl font-black tracking-tight text-orange-600">AmarBazar</p>
                <p className="mt-1 text-sm text-gray-500">Order invoice</p>
              </div>
              <div className="sm:text-right">
                <h2 className="text-3xl font-bold text-gray-900">Invoice</h2>
                <p className="mt-1 text-sm text-gray-500">Thank you for shopping with us.</p>
              </div>
            </header>

            <div className="grid gap-6 py-6 sm:grid-cols-2">
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Invoice to</h3>
                <p className="font-bold text-gray-900">{customerName}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-gray-600">
                  {[address.address, address.city].filter(Boolean).join('\n') || 'No delivery address provided'}
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  {customerEmail && <a href={`mailto:${customerEmail}`} className="block text-orange-600 hover:underline">{customerEmail}</a>}
                  {customerPhone && <a href={`tel:${customerPhone}`} className="block text-orange-600 hover:underline">{customerPhone}</a>}
                </div>
              </section>

              <div className="sm:ml-auto sm:w-full sm:max-w-sm">
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <th className="py-1.5 pr-4 text-left font-semibold text-gray-600 sm:text-right">Invoice No:</th>
                      <td className="py-1.5 text-right text-gray-900">{invoiceNumber}</td>
                    </tr>
                    <tr>
                      <th className="py-1.5 pr-4 text-left font-semibold text-gray-600 sm:text-right">Order Number:</th>
                      <td className="py-1.5 text-right text-gray-900">{String(orderNumber).slice(-8).toUpperCase()} </td>
                    </tr>
                    <tr>
                      <th className="py-1.5 pr-4 text-left font-semibold text-gray-600 sm:text-right">Invoice Date:</th>
                      <td className="py-1.5 text-right text-gray-900">{formatDate(order.createdAt)}</td>
                    </tr>
                    <tr>
                      <th className="py-1.5 pr-4 text-left font-semibold text-gray-600 sm:text-right">Payment:</th>
                      <td className="py-1.5 text-right text-gray-900">{order.paymentMethod || 'COD'}</td>
                    </tr>
                    <tr className="bg-emerald-50 font-bold text-emerald-800">
                      <th className="rounded-l-lg px-3 py-2 text-left sm:text-right">Amount Due:</th>
                      <td className="rounded-r-lg px-3 py-2 text-right">{formatCurrency(order.grandTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="overflow-x-auto border-b border-gray-200">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="bg-orange-600 text-white">
                    <th scope="col" className="rounded-tl-lg px-4 py-3 font-semibold">Products</th>
                    <th scope="col" className="px-4 py-3 text-center font-semibold">Quantity</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Rate</th>
                    <th scope="col" className="rounded-tr-lg px-4 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((item, index) => (
                    <tr key={`${item.product || item.name || 'item'}-${index}`} className={index % 2 ? 'bg-gray-50/70' : 'bg-white'}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-gray-900">{item.name || 'Product'}{item.variantLabel ? ` · ${item.variantLabel}` : ''}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{item.unit || 'piece'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center text-gray-700">{item.qty || 0}</td>
                      <td className="px-4 py-3.5 text-right text-gray-700">{formatCurrency(item.price)}</td>
                      <td className="px-4 py-3.5 text-right font-medium text-gray-900">{formatCurrency(Number(item.price || 0) * Number(item.qty || 0))}</td>
                    </tr>
                  ))}
                  {!items.length && (
                    <tr><td colSpan="4" className="px-4 py-8 text-center text-gray-500">No products found in this order.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <table className="w-full max-w-sm text-sm">
                <tbody>
                  <tr>
                    <th className="py-1.5 text-right font-semibold text-gray-600">Subtotal:</th>
                    <td className="py-1.5 pl-4 text-right font-semibold text-gray-900">{formatCurrency(order.subtotal)}</td>
                  </tr>
                  {Number(order.couponDiscount) > 0 && (
                    <tr>
                      <th className="py-1.5 text-right font-semibold text-emerald-700">Coupon{order.couponCode ? ` (${order.couponCode})` : ''}:</th>
                      <td className="py-1.5 pl-4 text-right font-semibold text-emerald-700">− {formatCurrency(order.couponDiscount)}</td>
                    </tr>
                  )}
                  {Number(order.taxAmount) > 0 && (
                    <tr>
                      <th className="py-1.5 text-right font-semibold text-gray-600">Tax:</th>
                      <td className="py-1.5 pl-4 text-right font-semibold text-gray-900">{formatCurrency(order.taxAmount)}</td>
                    </tr>
                  )}
                  <tr>
                    <th className="py-1.5 text-right font-semibold text-gray-600">Delivery:</th>
                    <td className="py-1.5 pl-4 text-right font-semibold text-gray-900">{Number(order.deliveryCharge) === 0 ? 'Free' : formatCurrency(order.deliveryCharge)}</td>
                  </tr>
                  <tr className="border-t border-gray-200">
                    <th className="py-2 text-right font-extrabold text-gray-900">Total:</th>
                    <td className="py-2 pl-4 text-right font-extrabold text-gray-900">{formatCurrency(order.grandTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <p className="font-semibold">Order {order.orderStatus || 'received'}.</p>
              <p className="mt-1">This invoice is your purchase receipt. Please keep it for your records.</p>
            </div>
          </div>

          <footer className="border-t border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-600 sm:px-8">
            For order support, please contact AmarBazar customer service.
          </footer>
        </div>
      </section>
    </div>
  );
}
