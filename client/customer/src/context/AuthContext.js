
























import { createContext, useContext, useState } from 'react';
import { authAPI } from '../services/apiService';

// ==========================================
// ১. অথেনটিকেশন কন্টেক্সট (AuthContext)
// ==========================================
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('userInfo');
      if (!savedUser) return null;
      const parsed = JSON.parse(savedUser);
      return parsed?.role === 'customer' ? parsed : null;
    } catch (error) {
      console.error('Saved customer could not be restored:', error);
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const isAuthInitialized = true;

  const persistUser = (userData) => {
    if (userData) {
      localStorage.setItem('userInfo', JSON.stringify(userData));
      localStorage.removeItem('managementToken');
    } else {
      localStorage.removeItem('userInfo');
      localStorage.removeItem('managementToken');
    }
    setUser(userData);
  };

  const login = async (email, password, requestedRole = null) => {
    setLoading(true);
    try {
      const response = await authAPI.login({ email, password });
      const authData = response?.data;
      const userData = authData?.user;

      if (!userData || !authData?.access_token) {
        throw new Error('টোকেন পাওয়া যায়নি');
      }

      const normalizedUser = {
        ...userData,
        token: authData.access_token,
        profilePic: userData.profilePic || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&q=80',
      };

      if (requestedRole && normalizedUser.role !== requestedRole) {
        throw new Error(`এই অ্যাকাউন্টটি ${normalizedUser.role} রোলে আছে`);
      }

      persistUser(normalizedUser);
      return normalizedUser;
    } catch (error) {
      persistUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const registerCustomer = async (registrationData) => {
    setLoading(true);
    try {
      const { data } = await authAPI.register(registrationData);
      if (data?.user?.role !== 'customer' || !data?.access_token) {
        throw new Error('Registration response was incomplete.');
      }

      const customer = {
        ...data.user,
        token: data.access_token,
        profilePic: data.user.profilePic || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&q=80',
      };
      persistUser(customer);
      return customer;
    } catch (error) {
      persistUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (credential) => {
    setLoading(true);
    try {
      const { data } = await authAPI.googleSignIn(credential);
      if (data?.user?.role !== 'customer' || !data?.access_token) {
        throw new Error('Google sign-in response was incomplete.');
      }

      const customer = {
        ...data.user,
        token: data.access_token,
        profilePic: data.user.profilePic || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&q=80',
      };
      persistUser(customer);
      return customer;
    } catch (error) {
      persistUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => persistUser(null);
  const updateUser = (updates) => persistUser({ ...user, ...updates });

  return (
    <AuthContext.Provider value={{ user, loading, isAuthInitialized, login, registerCustomer, loginWithGoogle, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// ==========================================
// ২. শপিং কার্ট কন্টেক্সট (CartContext)
// ==========================================
export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // কার্টের মোট আইটেম সংখ্যা হিসাব
  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);

  // কার্টে প্রোডাক্ট যোগ করা (পরিমাণ ১ বাড়ানো)
  const addToCart = (product) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.id === product.id);
      if (existingItem) {
        return prevItems.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prevItems, { ...product, qty: 1 }];
    });
    // প্রোডাক্ট কার্টে যোগ হলে নিজে থেকেই কার্ট ড্রয়ার ওপেন হবে (কাস্টমার এক্সপেরিয়েন্স ভালো করতে)
    setIsCartOpen(true);
  };

  // কার্ট থেকে কোয়ান্টিটি ১ কমানো
  const decreaseQuantity = (productId) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.id === productId);
      if (existingItem?.qty === 1) {
        return prevItems.filter((item) => item.id !== productId);
      }
      return prevItems.map((item) =>
        item.id === productId ? { ...item, qty: item.qty - 1 } : item
      );
    });
  };

  // কার্ট থেকে আইটেম সম্পূর্ণ ডিলেট করা
  const removeFromCart = (productId) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.id !== productId));
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        addToCart,
        decreaseQuantity,
        removeFromCart,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

// ==========================================
// ৩. ডুয়াল-মোড শপিং কার্ট কম্পোনেন্ট (ShoppingCart)
// ==========================================
export const ShoppingCart = ({ isPinned, onPinToggle }) => {
  const { 
    cartItems, 
    addToCart, 
    decreaseQuantity, 
    removeFromCart, 
    isCartOpen, 
    setIsCartOpen 
  } = useCart();

  // হিসাব নিকাশ
  const subtotal = cartItems.reduce((total, item) => total + (item.price * item.qty), 0);
  const deliveryCharge = subtotal >= 500 || subtotal === 0 ? 0 : 50;
  const grandTotal = subtotal + deliveryCharge;

  // কার্ট যদি ওপেন না থাকে এবং পিনও করা না থাকে, তবে কিছুই দেখাবে না
  if (!isCartOpen && !isPinned) return null;

  // কার্টের ভেতরের মূল কন্টেন্ট (যা পিন এবং ড্রয়ার উভয় মোডেই রেন্ডার হবে)
  const cartContent = (
    <div className={`h-full bg-white flex flex-col border-l border-slate-100 ${isPinned ? 'w-full' : 'w-screen max-w-md shadow-2xl'}`}>
      
      {/* 🛒 কার্ট হেডার */}
      <div className="px-4 py-5 sm:px-6 border-b border-slate-100 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛒</span>
            <h2 className="text-lg font-bold text-slate-800">শপিং কার্ট</h2>
            <span className="bg-orange-100 text-orange-600 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {cartItems.reduce((acc, item) => acc + item.qty, 0)} টি পণ্য
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* 📌 পিন বাটন */}
            {onPinToggle && (
              <button 
                onClick={onPinToggle}
                className={`p-1.5 rounded-full hover:bg-slate-100 transition focus:outline-none ${isPinned ? '-rotate-45 text-orange-500 scale-110 font-bold' : 'rotate-0 text-slate-400 hover:text-slate-600'}`}
                title={isPinned ? "আন-পিন করুন" : "ডান পাশে পিন করুন"}
              >
                📌
              </button>
            )}
            
            {/* ❌ ক্লোজ বাটন (শুধুমাত্র ড্রয়ার মোডে দেখাবে, পিনড মোডে প্যানেল ক্লোজ করার দরকার নেই) */}
            {!isPinned && (
              <button 
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                title="বন্ধ করুন"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 📦 প্রোডাক্ট লিস্ট এরিয়া (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50/40">
        {cartItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <span className="text-5xl mb-4 animate-bounce">🛒</span>
            <h3 className="text-base font-bold text-slate-700 mb-1">আপনার কার্টটি খালি!</h3>
            <p className="text-xs text-slate-400 mb-6 max-w-xs">পছন্দের পণ্য কার্টে যোগ করতে শপ ব্রাউজ করুন।</p>
            {!isPinned && (
              <button
                onClick={() => setIsCartOpen(false)}
                className="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold rounded-xl shadow-md"
              >
                কেনাকাটা চালিয়ে যান
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {cartItems.map((item) => (
              <div 
                key={item.id} 
                className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3 group"
              >
                {/* প্রোডাক্ট ইমেজ বা আইকন */}
                <div className="w-14 h-14 bg-slate-50 rounded-lg flex-shrink-0 flex items-center justify-center border border-slate-100 text-3xl">
                  {item.img || '👕'}
                </div>

                {/* বিবরণী ও কোয়ান্টিটি চেঞ্জার */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 truncate mb-0.5 group-hover:text-orange-500 transition-colors">
                    {item.name}
                  </h4>
                  <div className="text-xs text-slate-400">
                    <span className="font-semibold text-slate-700">৳{item.price}</span> × {item.qty}
                  </div>
                  
                  <div className="flex items-center justify-between mt-2">
                    {/* কার্টের কোয়ান্টিটি কন্ট্রোল */}
                    <div className="flex items-center bg-slate-50 rounded-lg p-0.5 border border-slate-100">
                      <button
                        onClick={() => decreaseQuantity(item.id)}
                        className="w-5.5 h-5.5 rounded-md bg-white shadow-xs flex items-center justify-center text-slate-600 hover:bg-orange-50 hover:text-orange-500 transition font-bold text-xs cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-bold text-slate-800 min-w-[20px] text-center">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => addToCart(item)}
                        className="w-5.5 h-5.5 rounded-md bg-white shadow-xs flex items-center justify-center text-slate-600 hover:bg-orange-50 hover:text-orange-500 transition font-bold text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {/* ডিলিট বাটন */}
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-slate-300 hover:text-red-500 p-1 rounded-lg transition"
                      title="আইটেমটি রিমুভ করুন"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 💵 কার্ট ফুটার */}
      {cartItems.length > 0 && (
        <div className="border-t border-slate-100 px-4 py-5 bg-white space-y-3">
          <div className="flex justify-between text-xs text-slate-500 pb-1.5 border-b border-dashed border-slate-100">
            <span>সাবটোটাল</span>
            <span className="font-semibold text-slate-700">৳{subtotal}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-500 pb-1.5 border-b border-dashed border-slate-100">
            <span>ডেলিভারি চার্জ</span>
            <span>
              {deliveryCharge === 0 ? (
                <span className="text-green-600 font-bold bg-green-50 px-1.5 py-0.5 rounded text-[10px]">ফ্রি ডেলিভারি</span>
              ) : (
                `৳${deliveryCharge}`
              )}
            </span>
          </div>
          <div className="flex justify-between text-sm font-bold text-slate-800 pt-1">
            <span>মোট মূল্য</span>
            <span className="text-base text-orange-600">৳{grandTotal}</span>
          </div>

          {/* প্রমোশনাল টেক্সট */}
          {subtotal < 500 && (
            <p className="text-[10px] text-center text-orange-500 bg-orange-50/50 py-1 rounded-md">
              আর মাত্র <span className="font-bold">৳{500 - subtotal}</span> কেনাকাটা করলেই পাচ্ছেন <span className="font-bold">ফ্রি ডেলিভারি!</span>
            </p>
          )}

          {/* চেকআউট বাটন */}
          <button
            onClick={() => alert('চেকআউট গেটওয়েতে পাঠানো হচ্ছে...')}
            className="w-full flex items-center justify-between bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-3 rounded-xl font-bold text-sm shadow-md shadow-orange-500/10 hover:opacity-95 transition"
          >
            <span>অর্ডার সম্পন্ন করুন ➔</span>
            <span className="bg-black/10 px-2 py-0.5 rounded text-xs">৳{grandTotal}</span>
          </button>
        </div>
      )}
    </div>
  );

  // ১. পিনড মোডে থাকলে সরাসরি কার্ট কন্টেন্ট রিটার্ন করবে (কোনো ফিক্সড বা ব্যাকড্রপ পোর্টাল হবে না)
  if (isPinned) {
    return cartContent;
  }

  // ২. ড্রয়ার মোডে থাকলে ফিক্সড পজিশন এবং ব্যাকড্রপ ব্লার সহ পোর্টাল প্যানেল দেখাবে
  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* ব্যাকড্রপ ওভারলে */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
        onClick={() => setIsCartOpen(false)}
      />
      {/* মূল কার্ট ড্রয়ার কন্টেন্ট */}
      <div className="relative h-full animate-slide-in">
        {cartContent}
      </div>
    </div>
  );
};
