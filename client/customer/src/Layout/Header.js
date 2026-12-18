import { useEffect, useState, useRef } from 'react';
import { useAuth } from "../hooks/useAuth";
import { ArrowUpToLine } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { orderAPI, productAPI } from '../services/apiService';
import { getSocket } from '../services/socket';
import ProfileMenu from './ProfileMenu';
import CustomerMessageNotifications from './CustomerMessageNotifications';

const useClickOutside = (ref, handler) => {
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) {
        return;
      }
      handler(event);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
};

const Header = ({ 
  setActiveTab, 
  activeTab, 
  hasGift = true, 
  toggleCart, 
  wishlistCount = 0,
  onOpenAuth, 
}) => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const [orderCount, setOrderCount] = useState(0);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [showNoResults, setShowNoResults] = useState(false);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  const [homeScrollProgress, setHomeScrollProgress] = useState(0);
  const [isHomeScrollingUp, setIsHomeScrollingUp] = useState(false);

  const searchWrapperRef = useRef(null);
  const mobileSearchWrapperRef = useRef(null);
  const suggestionListRef = useRef(null);
  const lastHomeScrollTopRef = useRef(0);

  useClickOutside(searchWrapperRef, () => {
    setSuggestions([]);
    setShowNoResults(false);
  });

  useClickOutside(mobileSearchWrapperRef, () => {
    setSuggestions([]);
    setShowNoResults(false);
  });

  const hasWishlistItems = wishlistCount > 0;
  const hasCustomerOrders = user?.role === 'customer' && orderCount > 0;

  useEffect(() => {
    let isCurrent = true;
    if (user?.role !== 'customer') {
      setOrderCount(0);
      return undefined;
    }

    const loadOrderCount = () => {
      orderAPI.getMyOrders().then(({ data }) => {
        if (isCurrent) setOrderCount(Array.isArray(data) ? data.filter((order) => order.orderStatus !== 'Completed').length : 0);
      }).catch(() => {
        if (isCurrent) setOrderCount(0);
      });
    };

    const socket = getSocket();
    loadOrderCount();
    socket.on('order-status-updated', loadOrderCount);
    socket.on('order-created', loadOrderCount);

    return () => {
      isCurrent = false;
      socket.off('order-status-updated', loadOrderCount);
      socket.off('order-created', loadOrderCount);
    };
  }, [user?._id, user?.id, user?.role]);

  useEffect(() => {
    const updateHomeScrollProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollableHeight) * 100)) : 0;
      setHomeScrollProgress(progress);

      const lastScrollTop = lastHomeScrollTopRef.current;
      const isScrollingUp = scrollTop < lastScrollTop;
      if (scrollTop <= 20 || !isScrollingUp) {
        setIsHomeScrollingUp(false);
      } else if (scrollTop > 50) {
        setIsHomeScrollingUp(true);
      }
      lastHomeScrollTopRef.current = scrollTop;

    };

    updateHomeScrollProgress();
    window.addEventListener('scroll', updateHomeScrollProgress, { passive: true });
    window.addEventListener('resize', updateHomeScrollProgress);
    return () => {
      window.removeEventListener('scroll', updateHomeScrollProgress);
      window.removeEventListener('resize', updateHomeScrollProgress);
    };
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      setActiveSuggestionIndex(-1);
      setShowNoResults(false);
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      setIsSuggestionsLoading(true);
      productAPI.getSearchSuggestions(searchQuery)
        .then(({ data }) => {
          const results = Array.isArray(data) ? data : [];
          setActiveSuggestionIndex(-1);
          setSuggestions(results);
          setShowNoResults(results.length === 0);
        })
        .catch(() => {
          setSuggestions([]); 
          setActiveSuggestionIndex(-1); 
          setShowNoResults(true);
        })
        .finally(() => {
          setIsSuggestionsLoading(false);
        });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  useEffect(() => {
    if (activeSuggestionIndex < 0 || !suggestionListRef.current) return;
    const activeItem = suggestionListRef.current.children[activeSuggestionIndex];
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeSuggestionIndex]);

  const showHomeScrollControl = isHomeScrollingUp && homeScrollProgress > 0;

  const handleHomeButtonClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSuggestionClick = (suggestionName) => {
    setSearchQuery(suggestionName);
    setSuggestions([]);
    setShowNoResults(false);
    setActiveSuggestionIndex(-1);
    setActiveTab(`search-results?q=${suggestionName}`);
    setIsMobileSearchOpen(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) { 
      setActiveTab(`search-results?q=${searchQuery}`); 
      setSuggestions([]); 
      setShowNoResults(false); 
      setActiveSuggestionIndex(-1); 
      setIsMobileSearchOpen(false);
    }
  };

  const handleKeyDown = (e) => {
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev >= suggestions.length - 1 ? 0 : prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (activeSuggestionIndex > -1) {
        e.preventDefault();
        handleSuggestionClick(suggestions[activeSuggestionIndex].name);
      }
    } else if (e.key === 'Escape') {
      setSuggestions([]); 
      setShowNoResults(false);
    }
  };

  const renderSuggestionsList = () => {
    if (suggestions.length === 0 && !showNoResults) return null;

    return (
      <div className="absolute left-0 right-0 top-full mt-2 bg-slate-800 rounded-lg shadow-xl z-30 max-h-80 overflow-y-auto border border-slate-700">
        {suggestions.length > 0 ? (
          <ul ref={suggestionListRef} className="py-1">
            {suggestions.map((suggestion, index) => {
              const parts = suggestion.name.split(new RegExp(`(${searchQuery})`, 'gi'));
              return (
                <li
                  key={suggestion._id}
                  onClick={() => handleSuggestionClick(suggestion.name)}
                  onMouseEnter={() => setActiveSuggestionIndex(index)}
                  className={`flex items-center gap-3 px-4 py-2 text-sm text-slate-300 cursor-pointer ${
                    index === activeSuggestionIndex ? 'bg-slate-700' : 'hover:bg-slate-700'
                  }`}
                >
                  <img src={suggestion.image} alt={suggestion.name} className="w-10 h-10 object-cover rounded" />
                  <span>
                    {parts.map((part, i) =>
                      part.toLowerCase() === searchQuery.toLowerCase() ? (
                        <strong key={i} className="text-orange-400">{part}</strong>
                      ) : (
                        <span key={i}>{part}</span>
                      )
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          showNoResults && <div className="p-4 text-sm text-slate-400">No results found.</div>
        )}
      </div>
    );
  };

  return (
    <div className="flex w-full items-center justify-between">
      {/* Middle: Desktop Global search bar */}
      <div ref={searchWrapperRef} className="flex-1 max-w-md mx-4 hidden md:block relative">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <div className="relative flex items-center">
            <input
              type="text"
              placeholder="Search for products, categories, or brands..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full bg-slate-800 text-sm text-gray-200 pl-10 pr-10 py-2 rounded-full border border-slate-700 focus:outline-none focus:border-orange-500 transition-all"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                aria-label="Clear search"
              >
                &times;
              </button>
            )}
          </div>
          <button type="submit" className="absolute right-3 top-2.5 text-gray-400" aria-label="Submit search">
            {isSuggestionsLoading ? (
              <div className="w-4 h-4 border-2 border-dashed rounded-full animate-spin border-orange-400"></div>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/></svg>
            )}
          </button>
          {renderSuggestionsList()}
        </form>
      </div>

      {/* Right side: Icons and controls */}
      <div className="flex items-center gap-0">
        <button
          type="button"
          onClick={() => setIsMobileSearchOpen(true)}
          className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base text-slate-200 transition hover:bg-slate-700 hover:text-orange-400"
          title="Search"
          aria-label="Open mobile search"
        >
          🔍
        </button>

        <div className="flex items-center gap-1">
          {user?.role === 'customer' && <CustomerMessageNotifications activeTab={activeTab} />}

          {hasGift && user?.role === 'customer' && (
            <button onClick={() => setActiveTab('offers')} className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition hover:bg-slate-800" title="Gift Offers" aria-label="Gift Offers">
              🎁<span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">3</span>
            </button>
          )}

          {hasWishlistItems && (
            <button onClick={() => setActiveTab('wishlist')} className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition hover:bg-slate-800" title="Wishlist" aria-label="Wishlist">
              ❤️<span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">{wishlistCount}</span>
            </button>
          )}

          <button onClick={toggleCart} className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition hover:bg-slate-800" title="Cart" aria-label={`Cart${cartCount ? `, ${cartCount} items` : ', empty'}`}>
            🛍️{cartCount > 0 && <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">{cartCount}</span>}
          </button>

          {hasCustomerOrders && (
            <button onClick={() => setActiveTab('track-order')} className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm text-slate-200" title="Order Tracking" aria-label="Order Tracking">
              📦<span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">{orderCount}</span>
            </button>
          )}
        </div>

        <div className="relative flex h-10 items-center justify-start">
          {showHomeScrollControl ? (
            <button
              type="button"
              onClick={handleHomeButtonClick}
              className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-orange-300 transition hover:bg-slate-700 hover:text-orange-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              title="Scroll to top"
              aria-label="Scroll to top"
            >
              <ArrowUpToLine size={20} />
            </button>
          ) : user ? (
            <div className="relative z-10">
              <ProfileMenu user={user} onNavigate={setActiveTab} onLogout={logout} />
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="relative z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full  font-bold text-slate-900 transition-all duration-300 ease-in-out focus:outline-none"
              title="Login"
              aria-label="Login"
            >
              <span className="text-lg">👤</span>
            </button>
          )}
          <svg className="pointer-events-none absolute left-0 top-1/2 z-20 h-9 w-9 -translate-y-1/2 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-600" />
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - homeScrollProgress} className="text-orange-400 transition-[stroke-dashoffset] duration-100" />
          </svg>
        </div>
      </div>

      {/* Mobile Search Overlay */}
      {isMobileSearchOpen && (
        <div ref={mobileSearchWrapperRef} className="absolute top-0 left-0 w-full h-16 bg-slate-900 flex items-center px-4 z-40">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder="Search for products..."
                className="w-full bg-slate-800 text-sm text-gray-200 pl-10 pr-10 py-2 rounded-full border border-slate-700 focus:outline-none focus:border-orange-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  aria-label="Clear search"
                >
                  &times;
                </button>
              )}
            </div>
            {renderSuggestionsList()}
          </form>
          <button
            onClick={() => setIsMobileSearchOpen(false)}
            className="ml-2 text-slate-400 text-2xl"
            aria-label="Close search"
          >
            &times;
          </button>
        </div>
      )}
    </div>
  );
};

export default Header;
