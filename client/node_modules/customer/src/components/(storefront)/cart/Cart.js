// path: src/components/Cart/ShoppingCart.jsx

import { useEffect, useState } from 'react';
import { FaEdit } from 'react-icons/fa';
import { useCart } from '../../../context/CartContext';
import { authAPI, orderAPI } from '../../../services/apiService';
import { useAuth } from '../../../hooks/useAuth';
import OrderReceipt from '../../../app/Customer/OrderReceipt';
import PackageEditModal from './PackageEditModal';

const Cart = ({ isPinned, onPinToggle, onRequireAuth, onClose }) => {
  const { 
    cartItems, 
    addToCart, 
    decreaseQuantity, 
    removeFromCart, 
    updatePackageInCart,
    clearCart,
    appliedCoupon,
    setAppliedCoupon,
    isCartOpen, 
    setIsCartOpen 
  } = useCart();
  const { user } = useAuth();

  const [isCheckout, setIsCheckout] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [completedOrder, setCompletedOrder] = useState(null);
  const [isAddressEditing, setIsAddressEditing] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [editingPackage, setEditingPackage] = useState(null);

  useEffect(() => {
    if (pendingCheckout && user?.role === 'customer') {
      setIsCheckout(true);
      setPendingCheckout(false);
    }
  }, [pendingCheckout, user?.role]);

  useEffect(() => {
    if (!isCheckout || !user?.token) return;

    const loadSavedAddress = async () => {
      setAddressError('');
      try {
        const { data } = await authAPI.getProfile();
        const savedAddress = data?.shippingAddress || {};
        setAddress(savedAddress.address || '');
        setCity(savedAddress.city || '');
        setPhone(savedAddress.phone || data?.phone || '');
        setIsAddressEditing(!savedAddress.address || !savedAddress.city || !savedAddress.phone);
      } catch {
        setAddressError('Saved address could not be loaded. Please enter it below.');
        setIsAddressEditing(true);
      }
    };

    loadSavedAddress();
  }, [isCheckout, user?.token]);

  const saveAddress = async () => {
    if (!address.trim() || !city.trim() || !phone.trim()) {
      setAddressError('Please complete address, city, and phone.');
      return false;
    }

    try {
      await authAPI.updateShippingAddress({ address, city, phone });
      setAddressError('');
      setIsAddressEditing(false);
      return true;
    } catch (error) {
      setAddressError(error.response?.data?.message || 'Could not save your address.');
      return false;
    }
  };

  const saleSubtotal = cartItems.reduce((total, item) => (
    total + (Number(item.price) || 0) * (Number(item.qty) || 1)
  ), 0);
  const discountTotal = cartItems.reduce((total, item) => {
    const salePrice = Number(item.price) || 0;
    const marketPrice = item.isPackage
      ? salePrice
      : Number(item.compareAtPrice ?? item.attributes?.compareAtPrice ?? salePrice) || 0;
    return total + Math.max(0, marketPrice - salePrice) * (Number(item.qty) || 1);
  }, 0);
  const subtotal = saleSubtotal + discountTotal;
  const subtotalAfterDiscount = saleSubtotal;
  const couponDiscount = appliedCoupon && subtotalAfterDiscount >= Number(appliedCoupon.minimum_order || 0)
    ? appliedCoupon.discount_type === 'percentage'
      ? Math.min(subtotalAfterDiscount, subtotalAfterDiscount * Math.min(100, Number(appliedCoupon.discount_value)) / 100)
      : Math.min(subtotalAfterDiscount, Number(appliedCoupon.discount_value))
    : 0;
  const taxableSubtotal = Math.max(0, subtotalAfterDiscount - couponDiscount);
  const taxAmount = taxableSubtotal > 0 ? Math.round(taxableSubtotal * 0.2) : 0;
  const shippingCost = taxableSubtotal > 0 && taxableSubtotal < 500 ? 30 : 0;
  const grandTotal = taxableSubtotal + taxAmount + shippingCost;
  const formatCurrency = (amount) => Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 });
  const getQuantityStep = (item) => item.attributes?.weightBased
    ? Math.max(0.001, Number(item.attributes?.quantityStep) || 0.001)
    : Math.max(1, Math.ceil(Number(item.attributes?.quantityStep) || 1));
  const formatQuantity = (item) => Number(item.qty || 0).toLocaleString('en-BD', {
    maximumFractionDigits: item.attributes?.weightBased ? 3 : 0,
  });

  if (completedOrder) {
    return <OrderReceipt order={completedOrder} onClose={() => { setCompletedOrder(null); (onClose || (() => setIsCartOpen(false)))(); }} />;
  }

  if (!isCartOpen && !isPinned) return null;

  const startCheckout = () => {
    if (user?.role === 'customer') {
      setIsCheckout(true);
      return;
    }
    setPendingCheckout(true);
    onRequireAuth?.();
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!address.trim() || !city.trim() || !phone.trim()) {
      alert('Please complete the shipping address form!');
      return;
    }

    if (user?.role !== 'customer') {
      alert('Please log in before placing an order.');
      return;
    }

    if (paymentMethod !== 'COD') {
      setAddressError('Online payment is not available yet. Please select Cash on Delivery.');
      return;
    }

    setIsSubmitting(true);

    try {
      const didSaveAddress = await saveAddress();
      if (!didSaveAddress) return;

      const orderPayload = {
        shipping_name: user.name,
        shipping_phone: phone.trim(),
        shipping_address: address.trim(),
        shipping_city: city.trim(),
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || undefined,
        items: cartItems.flatMap((item) => (
          item.isPackage
            ? (item.packageItems || []).map((packageItem) => ({
                product_id: String(item._id || item.id),
                quantity: Number(packageItem.qty) * Number(item.qty || 1),
                variant_id: packageItem.variantId || undefined,
                unit: packageItem.unit || item.attributes?.unit || 'piece',
              }))
            : [{
                product_id: String(item._id || item.id),
                quantity: Number(item.qty) || 1,
                variant_id: item.variantId || undefined,
                unit: item.unit || 'piece',
              }]
        )),
      };

      const orderResponse = await orderAPI.create(orderPayload);
      clearCart();
      setIsCheckout(false);
      setCompletedOrder(orderResponse.data);

    } catch (error) {
      const validationError = Object.values(error.response?.data?.errors || {}).flat()[0];
      alert(validationError || error.response?.data?.message || 'Failed to submit the order!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentOptions = [
    { 
      id: 'COD', 
      label: 'Cash on Delivery', 
      desc: 'Pay when you receive', 
      bgColor: 'bg-emerald-50/40 text-emerald-900 border-emerald-200/30',
      activeColor: 'ring-emerald-500 border-emerald-500 bg-emerald-100/50',
      badgeBg: 'bg-emerald-600 text-white',
      icon: '💵'
    },
    { 
      id: 'bKash', 
      label: 'bKash Online', 
      desc: 'Fast mobile payment', 
      bgColor: 'bg-pink-50/40 text-pink-900 border-pink-200/30',
      activeColor: 'ring-pink-500 border-pink-500 bg-pink-100/50',
      badgeBg: 'bg-pink-600 text-white',
      logoUrl: 'https://www.logo.wine/a/logo/BKash/BKash-Logo.wine.svg',
      fallbackIcon: '📱'
    },
    { 
      id: 'Nagad', 
      label: 'Nagad Online', 
      desc: 'Secure mobile wallet', 
      bgColor: 'bg-orange-50/40 text-orange-900 border-orange-200/30',
      activeColor: 'ring-orange-500 border-orange-500 bg-orange-100/50',
      badgeBg: 'bg-orange-600 text-white',
      logoUrl: 'https://download.logo.wine/logo/Nagad/Nagad-Logo.wine.svg',
      fallbackIcon: '💳'
    },
    { 
      id: 'SSLCommerz', 
      label: 'Card / Online', 
      desc: 'Visa, MasterCard, etc.', 
      bgColor: 'bg-blue-50/40 text-blue-900 border-blue-200/30',
      activeColor: 'ring-blue-500 border-blue-500 bg-blue-100/50',
      badgeBg: 'bg-blue-600 text-white',
      icon: '🌐'
    }
  ];

  const cartContent = (
    <div className="relative h-full w-80 sm:w-96 bg-black/15 backdrop-blur-2xl flex flex-col border-l border-white/80 shadow-[0_0_15px_rgba(255,255,255,0.6),inset_0_1px_2px_rgba(255,255,255,0.9)]">
    <div className="relative h-full w-80 sm:w-96">
      {/* মূল কার্ট কন্টেইনার */}
      <div onClick={(e) => e.stopPropagation()} className="h-full w-full bg-slate-100/15 backdrop-blur-2xl flex flex-col border-l border-white/80 shadow-[0_0_15px_rgba(255,255,255,0.6),inset_0_1px_2px_rgba(255,255,255,0.9)]">
        
        {/* Cart Header */}
        <div className="px-4 py-4 border-b border-white/50 bg-white/20 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🛒</span>
              <h2 className="text-base font-bold text-slate-800 drop-shadow-sm">
                {isCheckout ? 'Shipping Details' : 'Shopping Cart'}
              </h2>
              <span className="bg-orange-500/90 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-[0_0_6px_rgba(255,255,255,0.5)]">
                {cartItems.reduce((count, item) => (
                  count + (item.isPackage
                    ? (item.packageItems || []).reduce((packageCount, packageItem) => packageCount + Number(packageItem.qty || 0), 0) * Number(item.qty || 1)
                    : Number(item.qty || 0))
                ), 0)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {isCheckout && (
                <button 
                  type="button"
                  onClick={() => setIsCheckout(false)} 
                  className="text-xs text-slate-700 hover:text-slate-900 px-2 py-1 mr-1 bg-white/30 hover:bg-white/60 rounded-lg transition"
                >
                  ❮
                </button>
              )}
              
              {onPinToggle && (
                <button 
                  type="button"
                  onClick={onPinToggle}
                  className={`p-1.5 rounded-full hover:bg-white/30 transition focus:outline-none ${isPinned ? '-rotate-45 text-orange-600 scale-110' : 'text-slate-600 hover:text-slate-800'}`}
                  title={isPinned ? "Unpin" : "Pin to right"}
                >
                  📌
                </button>
              )}
              
              {!isPinned && (
                <button 
                  type="button"
                  onClick={onClose || (() => setIsCartOpen(false))}
                  className="p-1.5 rounded-full text-slate-600 hover:text-slate-800 hover:bg-white/30 transition cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Product List or Shipping Form Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-transparent">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <span className="text-5xl mb-4">🛒</span>
              <h3 className="text-base font-bold text-slate-800 drop-shadow-sm">Your cart is empty!</h3>
              <p className="text-xs text-slate-600 mt-1">Add items you love to your cart</p>
            </div>
          ) : isCheckout ? (
            <form onSubmit={handleCheckoutSubmit} className="space-y-4 bg-white/20 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-[0_0_10px_rgba(255,255,255,0.4)]">
              <div className="flex items-center justify-between border-b border-white/40 pb-2 mb-3">
                <h4 className="text-xs font-bold text-slate-800">Enter Delivery Address</h4>
                <button 
                  type="button"
                  onClick={() => clearCart()}
                  className="text-[10px] text-red-600 hover:underline cursor-pointer"
                >
                  Clear Cart
                </button>
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Address</label>
                {isAddressEditing ? (
                  <textarea 
                    required 
                    value={address} 
                    onChange={(e) => setAddress(e.target.value)} 
                    placeholder="House no., Road, Area, Thana"
                    className="w-full text-xs border border-white/80 bg-white/30 rounded-xl px-3 py-2 focus:outline-none focus:border-orange-500 shadow-inner"
                    rows="2"
                  />
                ) : (
                  <div className="rounded-xl border border-white/80 bg-white/20 p-3 text-xs text-slate-700 shadow-inner">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{address}</p>
                        <p className="mt-1">{city}</p>
                        <p className="mt-1">{phone}</p>
                      </div>
                      <button type="button" onClick={() => setIsAddressEditing(true)} className="font-semibold text-orange-600 hover:underline">Edit</button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                {isAddressEditing && (
                  <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">District / City</label>
                  <input 
                    required 
                    type="text" 
                    value={city} 
                    onChange={(e) => setCity(e.target.value)} 
                    placeholder="e.g., Dhaka, Chittagong"
                    className="w-full text-xs border border-white/80 bg-white/30 rounded-xl px-3 py-2 focus:outline-none focus:border-orange-500 shadow-inner"
                  />
                  </div>
                )}
              </div>

              <div>
                {isAddressEditing && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Active Mobile Number</label>
                    <input 
                    required 
                    type="tel" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)} 
                    placeholder="+88 01xxxxxxxxx"
                    className="w-full text-xs border border-white/80 bg-white/30 rounded-xl px-3 py-2 focus:outline-none focus:border-orange-500 shadow-inner"
                  />
                  </div>

                )}
              </div>
              {isAddressEditing && (
                  <button type="button" onClick={saveAddress} className="mb-3 w-full rounded-xl border border-white/80 bg-orange-100/30 py-2 text-xs font-bold text-orange-800 hover:bg-orange-100/50 shadow-xs">
                    Save address
                  </button>
                )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Payment Method</label>

                {addressError && <p className="mb-3 rounded-lg bg-red-50/40 p-2 text-xs text-red-600 border border-red-200/40">{addressError}</p>}
                
                <div className="grid grid-cols-2 gap-2">
                  {paymentOptions.map((option) => {
                    const isSelected = paymentMethod === option.id;
                    return (
                      <div
                        key={option.id}
                        onClick={() => setPaymentMethod(option.id)}
                        className={`relative rounded-xl p-3 cursor-pointer transition-all border text-left flex flex-col justify-between h-20 backdrop-blur-sm ${option.bgColor} ${
                          isSelected 
                            ? `ring-2 shadow-[0_0_8px_rgba(255,255,255,0.8)] scale-[1.02] ${option.activeColor}` 
                            : 'opacity-90 hover:opacity-100 hover:border-white/80'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          {option.logoUrl ? (
                            <div className="h-6 w-12 bg-white/50 rounded p-0.5 flex items-center justify-center border border-white/40 shadow-xs overflow-hidden">
                              <img src={option.logoUrl} alt={option.id} className="max-h-full max-w-full object-contain" />
                            </div>
                          ) : (
                            <span className="text-base">{option.icon}</span>
                          )}
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isSelected ? 'border-slate-800 bg-slate-800' : 'border-slate-400 bg-white/30'}`}>
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-bold truncate">{option.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {paymentMethod !== 'COD' && (
                  <p className="mt-2 text-[11px] leading-4 text-slate-600">Online payment is not available yet. Select Cash on Delivery to place your order.</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-4 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl transition shadow-md text-xs cursor-pointer"
              >
                {isSubmitting ? 'Processing order...' : 'Confirm Order & Get Receipt'}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button 
                  type="button"
                  onClick={() => clearCart()}
                  className="text-[11px] text-red-600 hover:text-red-700 font-medium cursor-pointer bg-white/20 px-2 py-0.5 rounded-md"
                >
                  Clear Cart
                </button>
              </div>

              {cartItems.map((item) => {
                const itemId = item._id || item.id;
                return (
                  <div key={item.cartLineId || itemId} className="bg-white/20 backdrop-blur-md p-3 rounded-xl border border-white/60 shadow-[0_0_10px_rgba(255,255,255,0.4)] flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/40 rounded-lg flex-shrink-0 flex items-center justify-center border border-white/60 overflow-hidden shadow-inner">
                      {item.images && item.images.length > 0 ? (
                        <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl">{item.img || '👕'}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate mb-0.5">{item.name}</h4>
                      <div className="text-[11px] text-slate-500">
                        {item.isPackage ? (
                          <span className="font-semibold text-orange-700">Package · ৳{formatCurrency(item.price)}</span>
                        ) : (
                          <span className="font-semibold text-slate-800">৳{formatCurrency(item.price)}{item.attributes?.weightBased ? ' / kg' : ''} × {formatQuantity(item)} {item.unit || 'piece'}</span>
                        )}
                        {item.variantLabel && <span className="ml-1 text-slate-600">· {item.variantLabel}</span>}
                      </div>
                      {item.isPackage && (
                        <ul className="mt-1 space-y-0.5 text-[10px] text-slate-600">
                          {(item.packageItems || []).map((packageItem) => (
                            <li key={packageItem.variantId}>
                              {packageItem.variantLabel} × {Number(packageItem.qty).toLocaleString('en-BD', { maximumFractionDigits: 3 })} {packageItem.unit}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex items-center justify-between mt-1.5">
                        {item.isPackage ? (
                          <span className="text-[10px] font-medium text-slate-500">Customize package contents</span>
                        ) : (
                          <div className="flex items-center bg-white/30 rounded-lg p-0.5 border border-white/50 shadow-inner">
                            <button type="button" onClick={() => decreaseQuantity(item.cartLineId || itemId, getQuantityStep(item))} className="w-5 h-5 rounded bg-white/50 flex items-center justify-center text-slate-700 font-bold text-xs cursor-pointer shadow-xs">-</button>
                            <span className="px-1.5 text-xs font-bold text-slate-900 min-w-[16px] text-center">{formatQuantity(item)}</span>
                            <button type="button" onClick={() => addToCart(item, getQuantityStep(item))} className="w-5 h-5 rounded bg-white/50 flex items-center justify-center text-slate-700 font-bold text-xs cursor-pointer shadow-xs">+</button>
                          </div>
                        )}
                        <div className="flex items-center">
                          {item.isPackage && (
                            <button
                              type="button"
                              onClick={() => setEditingPackage(item)}
                              aria-label={`Edit ${item.name} package`}
                              title="Edit package"
                              className="rounded p-1.5 text-slate-500 transition hover:bg-orange-50 hover:text-orange-600"
                            >
                              <FaEdit size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartLineId || itemId)}
                            aria-label={`Remove ${item.name} from cart`}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer text-xs"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart Footer */}
        {cartItems.length > 0 && !isCheckout && (
          <div className="border-t border-white/50 p-4 bg-white/20 backdrop-blur-md space-y-2.5 flex-shrink-0">
            <div className="flex justify-between text-xs text-slate-600 pb-1 border-b border-dashed border-white/40">
              <span>Items subtotal :</span>
              <span className="font-semibold text-slate-800">৳{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600 pb-1 border-b border-dashed border-white/40">
              <span>Discount :</span>
              <span className="font-semibold text-red-600">- ৳{formatCurrency(discountTotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600 pb-1 border-b border-dashed border-white/40">
              <span>Tax :</span>
              <span className="font-semibold text-slate-800">৳{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600 pb-1 border-b border-dashed border-white/40">
              <span>Subtotal :</span>
              <span className="font-semibold text-slate-800">৳{formatCurrency(subtotalAfterDiscount)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 pb-1 border-b border-dashed border-white/40">
                <span>Coupon {appliedCoupon.code} :</span>
                <span className="flex items-center gap-2 font-semibold">- ৳{formatCurrency(couponDiscount)} <button type="button" onClick={() => setAppliedCoupon(null)} className="text-red-500 underline">Remove</button></span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-600 pb-1 border-b border-dashed border-white/40">
              <span>Shipping Cost :</span>
              <span className="font-semibold text-slate-800">{shippingCost === 0 ? 'Free' : `৳${formatCurrency(shippingCost)}`}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-0.5">
              <span>Grand Total</span>
              <span className="text-base text-orange-600">৳{formatCurrency(grandTotal)}</span>
            </div>

            <button
              type="button"
              onClick={startCheckout}
              className="w-full flex items-center justify-between bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-md cursor-pointer hover:opacity-95 transition"
            >
              <span>Proceed to Shipping ➤</span>
              <span>৳{formatCurrency(grandTotal)}</span>
            </button>
          </div>
        )}
      </div>
    </div>
    {editingPackage && (
      <PackageEditModal
        key={editingPackage.cartLineId}
        item={editingPackage}
        cartItems={cartItems}
        onClose={() => setEditingPackage(null)}
        onSave={(packageItems, price) => {
          updatePackageInCart(editingPackage.cartLineId, packageItems, price);
          setEditingPackage(null);
        }}
      />
    )}
    </div>
  );

  if (isPinned) {
    return (
      <div className="fixed top-16 right-0 h-[calc(100vh-4rem)] z-40 pointer-events-auto">
        {cartContent}
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div className="absolute top-16 right-0 h-[calc(100vh-4rem)] pointer-events-auto">
        {cartContent}
      </div>
    </div>
  );
};

export default Cart;
