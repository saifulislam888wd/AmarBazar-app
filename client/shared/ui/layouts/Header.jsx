
import amarBazarLogo from '../../assets/Logos/AmarBazar-logo.png';

export default function HeaderLayout({
  children,
  onBack,
  onGoHome,
  isSidebarVisible = true,
  onToggleSidebar,
}) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between bg-slate-600 opacity-90 px-2 text-white shadow-md sm:px-4">
      <div className="flex shrink-0 items-center gap-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-200 transition hover:bg-slate-700 hover:text-orange-400"
            title="Go back"
            aria-label="Go back"
          >
            ❮
          </button>
        )}
        {!isSidebarVisible && onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-200 transition hover:bg-slate-700 hover:text-orange-400"
            title={isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
            aria-label={isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
            aria-expanded={isSidebarVisible}
          >
            &#9776;
          </button>
        )}
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="relative flex h-12 items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            title="Go to home"
            aria-label="Go to home"
          >
            <img src={amarBazarLogo} alt="AmarBazar" className="h-11 w-16 cursor-pointer object-contain sm:h-12 sm:w-[68px]" />
          </button>
        )}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </header>
  );
}
