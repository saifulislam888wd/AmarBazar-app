import { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Heart, Mail, MapPin, Phone, ShoppingBag, Star, UserRound } from 'lucide-react';
import Invoice from '../Invoice/Invoice';
import { useAuth } from '../../../../../customer/src/hooks/useAuth';
import { authAPI, orderAPI } from '../../../../../customer/src/services/apiService';

const TABS = [
  { id: 'orders', label: 'Orders', icon: ShoppingBag, countKey: 'orders' },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'wishlist', label: 'Wishlist', icon: Heart, countKey: 'wishlist' },
  { id: 'personal-info', label: 'Personal info', icon: UserRound },
];

const CustomerProfile = ({ wishlistItems = [], toggleWishlist, navigateTo }) => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('orders');
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [shippingAddress, setShippingAddress] = useState({
    address: '',
    city: '',
    phone: '',
  });
  const [orders, setOrders] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.profilePic || '');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadProfile = async () => {
      try {
        if (user?.token) {
          const [{ data: profileData }, orderResponse] = await Promise.all([
            authAPI.getProfile(),
            orderAPI.getMyOrders(),
          ]);
          if (!isCurrent) return;
          const profilePic = profileData?.profilePic || user?.profilePic || '';
          setProfile({
            name: profileData?.name || user?.name || '',
            email: profileData?.email || user?.email || '',
            phone: profileData?.phone || user?.phone || '',
          });
          setAvatarPreview(profilePic);
          updateUser({ profilePic });
          const savedAddress = profileData?.shippingAddress || {};
          setShippingAddress({
            address: savedAddress.address || '',
            city: savedAddress.city || '',
            phone: savedAddress.phone || profileData?.phone || user?.phone || '',
          });
          setOrders(orderResponse?.data || []);
        }
      } catch (requestError) {
        if (isCurrent) {
          setError(requestError.response?.data?.message || 'Unable to load profile information.');
        }
      }
    };

    loadProfile();
    return () => { isCurrent = false; };
  }, [user?.email, user?.name, user?.phone, user?.token]);

  useEffect(() => {
    setAvatarPreview(user?.profilePic || '');
  }, [user?.profilePic]);

  const handleAvatarChange = async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const previousPreview = avatarPreview;
    const localPreview = URL.createObjectURL(file);
    setAvatarPreview(localPreview);
    setIsUploadingPhoto(true);
    setMessage('');
    setError('');

    try {
      const { data } = await authAPI.uploadProfilePhoto(file);
      if (!data?.profilePic) throw new Error('The server did not return the saved profile photo.');
      setAvatarPreview(data.profilePic);
      updateUser({ profilePic: data.profilePic });
      setMessage('Profile photo updated successfully.');
    } catch (requestError) {
      setAvatarPreview(previousPreview);
      setError(requestError.response?.data?.message || requestError.message || 'Unable to upload the profile photo.');
    } finally {
      URL.revokeObjectURL(localPreview);
      setIsUploadingPhoto(false);
      input.value = '';
    }
  };

  const totalSpent = orders.reduce((sum, order) => sum + Number(order.grandTotal || 0), 0);
  const money = (value) => `৳${Number(value || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;

  if (selectedInvoice) {
    return <Invoice order={selectedInvoice} customer={user} onClose={() => setSelectedInvoice(null)} />;
  }

  return (
    <section className="w-full px-3 py-3 sm:px-4 lg:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6">
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">My profile</h1>
        </header>

        {message && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={18} /> {message}
          </div>
        )}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          <article className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col items-center gap-5 border-b border-dashed border-slate-200 pb-6 text-center sm:flex-row sm:text-left">
              <div className="relative">
                <input id="profile-avatar" className="hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={isUploadingPhoto} onChange={handleAvatarChange} />
                <label htmlFor="profile-avatar" className="block h-28 w-28 cursor-pointer overflow-hidden rounded-full border-4 border-white ring-2 ring-slate-200 transition hover:ring-orange-400" title="Change profile photo">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt={profile.name || 'Customer'} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400"><UserRound size={42} /></div>
                  )}
                </label>
                <label htmlFor="profile-avatar" className={`absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-orange-500 text-white shadow-sm ${isUploadingPhoto ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}>
                  {isUploadingPhoto ? <span className="text-[9px] font-bold">...</span> : <Camera size={16} />}
                </label>
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-bold text-slate-900">{profile.name || 'Customer'}</h2>
                <p className="mt-1 text-sm text-slate-500">{profile.email || 'Email not added'}</p>
                <span className="mt-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold capitalize text-orange-700">{user?.role || 'customer'}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Total spent</p>
                <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{money(totalSpent)}</p>
              </div>
              <div className="border-l border-slate-100 pl-3 text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Orders</p>
                <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{orders.length}</p>
              </div>
              <div className="border-l border-slate-100 pl-3 text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Member</p>
                <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">Customer</p>
              </div>
            </div>
          </article>

          <article className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-4">
              <h2 className="font-bold text-slate-900">Default address</h2>
            </div>
            <div className="py-5">
              {shippingAddress.address ? (
                <div className="text-sm leading-6 text-slate-600">
                  <p className="font-semibold text-slate-800">{shippingAddress.address}</p>
                  {shippingAddress.city && <p>{shippingAddress.city}</p>}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No delivery address has been added yet.</p>
              )}
            </div>
            <div className="space-y-3 border-t border-dashed border-slate-200 pt-4">
              <a href={`mailto:${profile.email}`} className="flex items-center gap-3 text-sm text-slate-600 hover:text-orange-600">
                <Mail size={16} className="text-slate-400" /><span className="truncate">{profile.email || 'Not added'}</span>
              </a>
              <a href={profile.phone ? `tel:${profile.phone}` : '#'} className="flex items-center gap-3 text-sm text-slate-600 hover:text-orange-600">
                <Phone size={16} className="text-slate-400" /><span>{profile.phone || 'Not added'}</span>
              </a>
               <a href={shippingAddress.address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shippingAddress.address)}` : '#'} className="flex items-center gap-3 text-sm text-slate-600 hover:text-orange-600">
                <MapPin size={16} className="text-slate-400" /><span>Delivery address</span>
              </a>
            </div>
          </article>
        </div>

        <div className="mt-8 overflow-x-auto border-b border-slate-200">
          <div className="flex min-w-max gap-6" role="tablist">
            {TABS.map(({ id, label, icon: Icon, countKey }) => {
              const isActive = activeTab === id;
              const count = countKey === 'orders' ? orders.length : countKey === 'wishlist' ? wishlistItems.length : null;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${isActive ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'}`}
                >
                  <Icon size={17} /> {label}
                  {count !== null && <span className="text-xs font-medium text-slate-400">({count})</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-6">
          {activeTab === 'orders' && (
            <section aria-label="Orders" className="space-y-4">
              {!orders.length ? (
                <article className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <ShoppingBag className="mx-auto text-slate-300" size={32} />
                  <p className="mt-3 text-sm text-slate-500">You have not placed an order yet.</p>
                  <button type="button" onClick={() => navigateTo?.('home')} className="mt-3 text-sm font-bold text-orange-600 hover:text-orange-700">Start shopping</button>
                </article>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold">Order</th>
                        <th scope="col" className="px-5 py-3 font-semibold">Date</th>
                        <th scope="col" className="px-5 py-3 font-semibold">Items</th>
                        <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                        <th scope="col" className="px-5 py-3 text-right font-semibold">Total</th>
                        <th scope="col" className="px-5 py-3 text-right font-semibold">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((order) => (
                        <tr key={order._id} className="align-top text-slate-700">
                          <th scope="row" className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                            #{order._id?.slice(-6).toUpperCase()}
                          </th>
                          <td className="whitespace-nowrap px-5 py-4">
                            {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td className="min-w-52 px-5 py-4">
                            {(order.orderItems || []).length ? (
                              <ul className="space-y-1">
                                {order.orderItems.map((item, index) => (
                                  <li key={`${item.product?._id || item.product || item.name}-${index}`}>
                                    {item.name} <span className="text-slate-500">× {item.qty}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : '—'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4">
                            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                              {order.orderStatus || 'Pending'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-900">
                            {money(order.grandTotal)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <button type="button" onClick={() => setSelectedInvoice(order)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                              View invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === 'reviews' && (
            <article className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <Star className="mx-auto text-amber-400" size={32} />
              <h2 className="mt-3 font-bold text-slate-900">Your reviews</h2>
              <p className="mt-1 text-sm text-slate-500">Reviews you submit on product pages will be associated with those products.</p>
              <button type="button" onClick={() => navigateTo?.('home')} className="mt-4 text-sm font-bold text-orange-600 hover:text-orange-700">Browse products</button>
            </article>
          )}

          {activeTab === 'wishlist' && (
            <section aria-label="Wishlist" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="font-bold text-slate-900">Your wishlist</h2>
                <span className="text-sm text-slate-500">{wishlistItems.length} items</span>
              </div>
              {wishlistItems.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {wishlistItems.map((item) => {
                    const productId = item._id || item.id;
                    const image = item.images?.[0] || item.image_url || item.imageUrl;
                    return (
                      <article key={productId} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3">
                        {image ? <img src={image} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-slate-100 object-cover" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400"><Heart size={20} /></div>}
                        <button type="button" onClick={() => navigateTo?.(`product-details-${productId}`)} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-sm font-semibold text-slate-800 hover:text-orange-600">{item.name}</span>
                          <span className="mt-1 block text-sm font-bold text-orange-600">{money(item.price)}</span>
                        </button>
                        <button type="button" onClick={() => toggleWishlist?.(item)} className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">Remove</button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-sm text-slate-500">Your wishlist is empty.</p>
                  <button type="button" onClick={() => navigateTo?.('home')} className="mt-3 text-sm font-bold text-orange-600 hover:text-orange-700">Browse products</button>
                </div>
              )}
            </section>
          )}

          {activeTab === 'personal-info' && (
            <article className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-bold text-slate-900">Personal information</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><label className="text-xs font-bold uppercase tracking-wide text-slate-400">Full name</label><p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800">{profile.name || 'Not added'}</p></div>
                <div><label className="text-xs font-bold uppercase tracking-wide text-slate-400">Email address</label><p className="mt-2 truncate rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800">{profile.email || 'Not added'}</p></div>
                <div><label className="text-xs font-bold uppercase tracking-wide text-slate-400">Phone number</label><p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800">{profile.phone || 'Not added'}</p></div>
                <div><label className="text-xs font-bold uppercase tracking-wide text-slate-400">Account role</label><p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium capitalize text-slate-800">{user?.role || 'customer'}</p></div>
              </div>
            </article>
          )}

        </div>
      </div>
    </section>
  );
};

export default CustomerProfile;
