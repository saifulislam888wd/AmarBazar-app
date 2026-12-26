// shared/ui/layouts/Sidebar
import { Menu, Pin } from 'lucide-react';

export default function SidebarLayout({
  children,
  isExpanded = false,
  isVisible = true,
  isPinned = false,
  setIsPinned,
  headerAction,
  onToggleVisibility,
  onMouseEnter,
  onMouseLeave,
}) {
  return (
    <aside
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-expanded={isExpanded && isVisible}
      aria-hidden={!isVisible}
      style={{ position: 'fixed', top: '4rem', bottom: 0, left: 0 }}
      className={`fixed left-0 top-16 z-40 flex flex-col justify-between overflow-hidden border-r border-slate-800 bg-slate-900 text-gray-300 shadow-2xl transition-all duration-300 ease-in-out select-none will-change-[width,transform] ${
        isVisible ? (isExpanded ? 'w-64' : 'w-14') : 'w-0 border-r-0'
      } ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'}`}
    >
      <div className="shrink-0 px-1 pt-1">
        <div className="flex h-12 min-h-12 items-center justify-between rounded-lg px-2 py-1">
          <button
            type="button"
            onClick={onToggleVisibility}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg p-1 text-lg text-slate-200 transition hover:bg-slate-700 hover:text-orange-400"
            aria-label="Toggle sidebar visibility"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          {isExpanded && (
            <>
              <span className="ml-2 flex-1 whitespace-nowrap text-left text-sm font-semibold tracking-wide text-slate-200">Menu</span>
              {headerAction}
              <button
                type="button"
                onClick={() => setIsPinned?.(!isPinned)}
                aria-label={isPinned ? 'Unpin Sidebar' : 'Pin Sidebar'}
                aria-pressed={isPinned}
                title={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${isPinned ? 'translate-y-0.5 scale-90 bg-slate-800 text-orange-500 shadow-[inset_0_2px_5px_rgba(0,0,0,0.55)]' : 'text-gray-400 hover:bg-slate-700 hover:text-white active:translate-y-0.5 active:scale-90 active:shadow-inner'}`}
              >
                <Pin
                  size={16}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ease-out ${isPinned ? 'rotate-45 translate-y-0.5' : ''}`}
                  fill={isPinned ? 'currentColor' : 'none'}
                />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </aside>
  );
}
