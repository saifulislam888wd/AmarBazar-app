import { useEffect, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { authAPI } from '../../../services/apiService';

const Profile = () => {
  const { user } = useAuth();
  const [shippingAddress, setShippingAddress] = useState(null);

  useEffect(() => {
    if (!user?.token) return;
    authAPI.getProfile()
      .then(({ data }) => setShippingAddress(data?.shippingAddress || null))
      .catch(() => setShippingAddress(null));
  }, [user?.token]);

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-800">My profile</h1>
      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <img src={user?.profilePic} alt="Profile" className="h-16 w-16 rounded-full border-2 border-orange-500 object-cover" />
        <div>
          <p className="text-lg font-semibold text-slate-800">{user?.name}</p>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <span className="mt-2 inline-block rounded-full bg-orange-100 px-2.5 py-1 text-xs font-medium capitalize text-orange-700">{user?.role}</span>
        </div>
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-800">Saved delivery address</h2>
        {shippingAddress?.address ? <div className="mt-3 text-sm leading-6 text-slate-600"><p className="font-medium text-slate-800">{shippingAddress.address}</p><p>{shippingAddress.city}</p><p>{shippingAddress.phone}</p></div> : <p className="mt-3 text-sm text-slate-500">Your saved address will appear here after you add it at checkout.</p>}
      </div>
    </section>
  );
};

export default Profile
