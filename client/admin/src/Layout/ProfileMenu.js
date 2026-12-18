import { useEffect, useRef, useState } from 'react';

const ProfileMenu = ({ user, onNavigate, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const closeMenu = () => setIsOpen(false);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) closeMenu();
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const goTo = (tab) => {
    closeMenu();
    onNavigate(tab);
  };

  const dashboardTab = 'admin-dashboard';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex items-center justify-center rounded-lg outline-none transition hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        <img src={user.profilePic} alt={`${user.name}'s profile`} className="h-9 w-9 rounded-full border-2 border-orange-500 object-cover" />
      </button>

      {isOpen && (
        <div role="menu" aria-label="Profile menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-700 bg-slate-800/95 shadow-2xl backdrop-blur-sm">
          <div className="absolute -top-2 right-4 h-4 w-4 rotate-45 border-l border-t border-slate-700 bg-slate-800" />
          <div className="border-b border-slate-700 px-4 py-3">
            <p className="text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>
          <button type="button" role="menuitem" onClick={() => goTo('profile')} className="w-full px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-slate-700 hover:text-white">
            <span className="flex items-center gap-2"><span aria-hidden="true">👤</span> My profile</span>
          </button>
          {user.role === 'admin' && (
            <button type="button" role="menuitem" onClick={() => goTo('admin-account-settings')} className="w-full px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-slate-700 hover:text-white">
              <span className="flex items-center gap-2"><span aria-hidden="true">🔐</span> User ID / Password</span>
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => goTo(dashboardTab)} className="w-full px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-slate-700 hover:text-white">
            <span className="flex items-center gap-2"><span aria-hidden="true">📊</span> Dashboard</span>
          </button>
          <button type="button" role="menuitem" onClick={() => { closeMenu(); onLogout(); }} className="w-full px-4 py-3 text-left text-sm text-red-400 transition hover:bg-slate-700">
            <span className="flex items-center gap-2"><span aria-hidden="true">🚪</span> Logout</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
